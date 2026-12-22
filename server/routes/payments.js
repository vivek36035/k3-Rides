const crypto = require('crypto');
const express = require('express');
const Razorpay = require('razorpay');
const { repos, getGlobalSettings, updateGlobalSettings } = require('../utils/dataStore');
const { computeTripBill } = require('../utils/billing');
const { protect } = require('../middleware/auth');

const router = express.Router();

function getRazorpayKeys() {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret };
}

function getRazorpayClient() {
  const keys = getRazorpayKeys();
  if (!keys) return null;
  return {
    keys,
    client: new Razorpay({ key_id: keys.keyId, key_secret: keys.keySecret }),
  };
}

// GET /api/payments/config (Safe public check — never leaks RAZORPAY_KEY_SECRET)
router.get('/config', (_req, res) => {
  const keys = getRazorpayKeys();
  return res.json({
    configured: Boolean(keys),
    provider: 'razorpay',
    mode: keys ? (keys.keyId.startsWith('rzp_live_') ? 'live' : 'test') : null,
    keyId: keys ? keys.keyId : null,
  });
});

// POST /api/payments/razorpay/order (Computes authoritative bill server-side and creates Razorpay order)
router.post('/razorpay/order', async (req, res) => {
  try {
    const rzp = getRazorpayClient();
    if (!rzp) {
      return res.status(503).json({
        code: 'PAYMENT_NOT_CONFIGURED',
        message: 'Razorpay is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to server/.env and restart.',
      });
    }

    const code = String(req.body?.bookingCode || '').trim().toUpperCase();
    if (!code) {
      return res.status(400).json({ message: 'Booking code is required.' });
    }

    const [trip, settings] = await Promise.all([
      repos.trips.findOne((t) => String(t.bookingCode || '').toUpperCase() === code, { bookingCode: code }),
      getGlobalSettings(),
    ]);
    if (!trip) return res.status(404).json({ message: `No booking found for code "${code}".` });
    if (trip.status === 'cancelled') return res.status(400).json({ message: 'Cancelled trips cannot be paid.' });
    if (trip.customerPaymentStatus === 'paid') return res.status(400).json({ message: 'This invoice is already paid.' });

    const bill = computeTripBill(trip, settings.globalCommissionRate);
    const amountInPaise = Math.round(Number(bill.totalPayable) * 100);

    const order = await rzp.client.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: trip.bookingCode,
      notes: {
        bookingCode: trip.bookingCode,
        route: `${trip.origin} to ${trip.destination}`,
        customerName: trip.customerName,
      },
    });

    await repos.trips.updateById(trip._id, {
      ...bill,
      razorpayOrderId: order.id,
    });

    return res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: rzp.keys.keyId,
      bookingCode: trip.bookingCode,
      customerName: trip.customerName,
      customerPhone: trip.customerPhone || '',
      totalPayable: bill.totalPayable,
      description: `${trip.origin} → ${trip.destination} (${trip.vehicleType})`,
    });
  } catch (err) {
    return res.status(500).json({
      message: err?.error?.description || err.message || 'Could not create Razorpay order.',
    });
  }
});

// POST /api/payments/razorpay/verify (Cryptographically verifies HMAC SHA-256 signature)
router.post('/razorpay/verify', async (req, res) => {
  try {
    const keys = getRazorpayKeys();
    if (!keys) {
      return res.status(503).json({ message: 'Razorpay is not configured on the server.' });
    }

    const { bookingCode, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!bookingCode || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: 'Incomplete payment verification payload.' });
    }

    const expectedHex = crypto
      .createHmac('sha256', keys.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedHex, 'utf8');
    const receivedBuf = Buffer.from(String(razorpay_signature), 'utf8');
    const valid =
      expectedBuf.length === receivedBuf.length && crypto.timingSafeEqual(expectedBuf, receivedBuf);

    if (!valid) {
      return res.status(400).json({ message: 'Payment signature verification failed. Payment not accepted.' });
    }

    const code = String(bookingCode).trim().toUpperCase();
    const [trip, settings] = await Promise.all([
      repos.trips.findOne((t) => String(t.bookingCode || '').toUpperCase() === code, { bookingCode: code }),
      getGlobalSettings(),
    ]);
    if (!trip) return res.status(404).json({ message: 'Booking not found.' });
    if (trip.razorpayOrderId && trip.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({ message: 'Order ID mismatch for this booking.' });
    }
    if (trip.customerPaymentStatus === 'paid') {
      return res.json({ message: 'Invoice already verified and paid.', trip });
    }

    const bill = computeTripBill(trip, settings.globalCommissionRate);
    const updated = await repos.trips.updateById(trip._id, {
      ...bill,
      customerPaymentStatus: 'paid',
      customerPaymentMethod: 'Razorpay Online',
      customerPaidAt: new Date().toISOString(),
      paymentRef: razorpay_payment_id,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
    });

    await repos.walletTransactions.create({
      referenceId: razorpay_payment_id,
      partyName: trip.customerName,
      category: 'Commission Fee',
      type: 'credit',
      amount: bill.commissionAmount,
      status: 'settled',
      note: `${bill.commissionRate}% fee on ${trip.bookingCode} via Razorpay • Bill ₹${bill.totalPayable.toLocaleString('en-IN')}`,
    });

    await updateGlobalSettings({
      feesCollectedTotal: Number(settings.feesCollectedTotal || 0) + bill.commissionAmount,
      adminWalletBalance: Number((Number(settings.adminWalletBalance || 0) + bill.commissionAmount).toFixed(2)),
    });

    return res.json({
      message: `Online payment of ₹${bill.totalPayable.toLocaleString('en-IN')} verified successfully!`,
      trip: { ...updated, ...bill, customerPaymentStatus: 'paid', customerPaymentMethod: 'Razorpay Online', paymentRef: razorpay_payment_id },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Payment verification failed', error: err.message });
  }
});

// POST /api/payments/razorpay/driver-order (Admin: create Razorpay order for driver net payout)
router.post('/razorpay/driver-order', protect, async (req, res) => {
  try {
    const rzp = getRazorpayClient();
    if (!rzp) {
      return res.status(503).json({
        code: 'PAYMENT_NOT_CONFIGURED',
        message: 'Razorpay is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to server/.env and restart.',
      });
    }

    const tripId = String(req.body?.tripId || '').trim();
    if (!tripId) {
      return res.status(400).json({ message: 'Trip ID is required.' });
    }

    const [trip, settings] = await Promise.all([repos.trips.findById(tripId), getGlobalSettings()]);
    if (!trip) return res.status(404).json({ message: 'Trip not found.' });
    if (trip.status === 'cancelled') return res.status(400).json({ message: 'Cancelled trips cannot be paid out.' });
    if (!trip.driverName || trip.driverName === 'Pending Assignment') {
      return res.status(400).json({ message: 'Assign a driver before releasing payout.' });
    }
    if (trip.driverPayoutStatus === 'paid') {
      return res.status(400).json({ message: 'Driver payout has already been released.' });
    }

    const bill = computeTripBill(trip, settings.globalCommissionRate);
    const amountInPaise = Math.round(Number(bill.driverPayoutAmount) * 100);

    const order = await rzp.client.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `DRV-${trip.bookingCode}`,
      notes: {
        type: 'driver_payout',
        tripId: String(trip._id),
        bookingCode: trip.bookingCode,
        driverName: trip.driverName,
      },
    });

    return res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: rzp.keys.keyId,
      tripId: String(trip._id),
      bookingCode: trip.bookingCode,
      driverName: trip.driverName,
      driverPayoutAmount: bill.driverPayoutAmount,
      description: `Driver Payout • ${trip.driverName} (${trip.bookingCode})`,
    });
  } catch (err) {
    return res.status(500).json({
      message: err?.error?.description || err.message || 'Could not create driver payout Razorpay order.',
    });
  }
});

// POST /api/payments/razorpay/driver-verify (Admin: verify Razorpay signature & mark driver payout paid)
router.post('/razorpay/driver-verify', protect, async (req, res) => {
  try {
    const keys = getRazorpayKeys();
    if (!keys) {
      return res.status(503).json({ message: 'Razorpay is not configured on the server.' });
    }

    const { tripId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!tripId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: 'Missing Razorpay verification fields.' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', keys.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf8');
    const receivedBuf = Buffer.from(String(razorpay_signature), 'utf8');
    const isValid = expectedBuf.length === receivedBuf.length && crypto.timingSafeEqual(expectedBuf, receivedBuf);

    if (!isValid) {
      return res.status(400).json({ message: 'Invalid Razorpay payment signature.' });
    }

    const [trip, settings] = await Promise.all([repos.trips.findById(tripId), getGlobalSettings()]);
    if (!trip) return res.status(404).json({ message: 'Trip not found.' });
    if (trip.driverPayoutStatus === 'paid') {
      return res.json({ message: 'Driver payout already verified and paid.', trip });
    }

    const bill = computeTripBill(trip, settings.globalCommissionRate);
    const updated = await repos.trips.updateById(trip._id, {
      ...bill,
      driverPayoutStatus: 'paid',
      driverPayoutMethod: 'Razorpay Online',
      driverPaidAt: new Date().toISOString(),
      driverPayoutRef: razorpay_payment_id,
    });

    await repos.walletTransactions.create({
      referenceId: razorpay_payment_id,
      partyName: trip.driverName,
      category: 'Payout',
      type: 'debit',
      amount: bill.driverPayoutAmount,
      status: 'settled',
      note: `Driver net payout for ${trip.bookingCode} via Razorpay (after ₹${bill.commissionAmount} K3 fee)`,
    });

    return res.json({
      message: `Released ₹${bill.driverPayoutAmount.toLocaleString('en-IN')} to ${trip.driverName} via Razorpay!`,
      trip: updated,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Driver payout verification failed', error: err.message });
  }
});

module.exports = router;
