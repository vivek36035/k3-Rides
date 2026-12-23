const express = require('express');
const { repos, getGlobalSettings, updateGlobalSettings } = require('../utils/dataStore');
const { computeTripBill } = require('../utils/billing');
const { estimateRouteDistanceKm } = require('../utils/distance');
const { protect } = require('../middleware/auth');

const router = express.Router();

const TRUCK_MAX_TONS = {
  '14FT Open Body': 9,
  '17FT Closed Truck': 12,
  '20FT Container': 18,
  '32FT Multi-Axle': 28,
};

function enrichTrip(trip, globalRate = 2) {
  return {
    ...trip,
    ...computeTripBill(trip, globalRate),
  };
}

// Public trip tracking by booking code (safe public fields only - never exposes Aadhaar/DL/RC)
router.get('/track/:code', async (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    if (!code) return res.status(400).json({ message: 'Please enter a valid booking code.' });

    const [trip, settings] = await Promise.all([
      repos.trips.findOne((t) => String(t.bookingCode || '').toUpperCase() === code, { bookingCode: code }),
      getGlobalSettings(),
    ]);
    if (!trip) {
      return res.status(404).json({ message: `No booking found for code "${code}".` });
    }

    const bill = computeTripBill(trip, settings.globalCommissionRate);

    let driverInfo = null;
    if (trip.driverName && trip.driverName !== 'Pending Assignment') {
      const driver = await repos.drivers.findOne(
        (d) => String(d.name || '').toLowerCase() === String(trip.driverName).toLowerCase(),
        { name: trip.driverName }
      );
      if (driver) {
        driverInfo = {
          name: driver.name,
          phone: driver.phone,
          vehiclePlate: driver.vehiclePlate,
          vehicleType: driver.vehicleType,
          currentLocation: driver.currentLocation,
          gpsLive: Boolean(driver.gpsLive),
          gpsCoords: driver.gpsCoords || null,
          rating: driver.rating || 4.8,
          verified: driver.kycStatus === 'approved',
        };
      }
    }

    // Ensure legacy trips also get Pickup & Drop OTPs
    let pickupOtp = trip.pickupOtp;
    let dropOtp = trip.dropOtp;
    if (!pickupOtp || !dropOtp) {
      pickupOtp = pickupOtp || String(Math.floor(1000 + Math.random() * 9000));
      dropOtp = dropOtp || String(Math.floor(1000 + Math.random() * 9000));
      await repos.trips.updateById(trip._id, { pickupOtp, dropOtp });
    }

    return res.json({
      bookingCode: trip.bookingCode,
      origin: trip.origin,
      destination: trip.destination,
      customerName: trip.customerName,
      driverName: trip.driverName,
      vehicleType: trip.vehicleType,
      loadWeightTons: trip.loadWeightTons,
      material: trip.material,
      distanceKm: trip.distanceKm,
      status: trip.status,
      pickupOtp,
      dropOtp,
      notes: trip.notes,
      createdAt: trip.createdAt,
      updatedAt: trip.updatedAt || trip.createdAt,
      ...bill,
      driver: driverInfo,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Could not look up booking', error: err.message });
  }
});

// Public Customer Payment / Checkout for a booking code
router.post('/track/:code/pay', async (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const method = String(req.body?.method || 'UPI').trim();
    const allowedMethods = ['UPI', 'Card', 'Net Banking', 'Cash on Delivery'];
    if (!allowedMethods.includes(method)) {
      return res.status(400).json({ message: 'Invalid payment method selected.' });
    }

    const [trip, settings] = await Promise.all([
      repos.trips.findOne((t) => String(t.bookingCode || '').toUpperCase() === code, { bookingCode: code }),
      getGlobalSettings(),
    ]);
    if (!trip) return res.status(404).json({ message: `No booking found for code "${code}".` });
    if (trip.status === 'cancelled') {
      return res.status(400).json({ message: 'Cancelled trips cannot be paid.' });
    }
    if (trip.customerPaymentStatus === 'paid') {
      return res.status(400).json({ message: 'This invoice is already paid.' });
    }

    const bill = computeTripBill(trip, settings.globalCommissionRate);
    const paymentRef = `PAY-K3-${Math.floor(100000 + Math.random() * 900000)}`;
    const paidAt = new Date().toISOString();

    const updated = await repos.trips.updateById(trip._id, {
      ...bill,
      customerPaymentStatus: 'paid',
      customerPaymentMethod: method,
      customerPaidAt: paidAt,
      paymentRef,
    });

    // Record K3 commission fee into Wallet & Ledger automatically
    await repos.walletTransactions.create({
      referenceId: paymentRef,
      partyName: trip.customerName,
      category: 'Commission Fee',
      type: 'credit',
      amount: bill.commissionAmount,
      status: 'settled',
      note: `${bill.commissionRate}% fee on ${trip.bookingCode} (${method}) • Bill ₹${bill.totalPayable.toLocaleString('en-IN')}`,
    });

    await updateGlobalSettings({
      feesCollectedTotal: Number(settings.feesCollectedTotal || 0) + bill.commissionAmount,
      adminWalletBalance: Number((Number(settings.adminWalletBalance || 0) + bill.commissionAmount).toFixed(2)),
    });

    return res.json({
      message: `Payment of ₹${bill.totalPayable.toLocaleString('en-IN')} recorded via ${method}!`,
      trip: enrichTrip(updated, settings.globalCommissionRate),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Payment failed', error: err.message });
  }
});

// Public load/booking posting from K3 Rides Website
router.post('/public', async (req, res) => {
  try {
    const { origin, destination, originCoords, destinationCoords, customerName, customerPhone, vehicleType, loadWeightTons, material, notes } = req.body || {};
    if (!origin || !destination || !customerName || !customerPhone) {
      return res.status(400).json({ message: 'Origin, destination, name, and phone are required' });
    }
    const settings = await getGlobalSettings();
    const chosenVehicle = vehicleType || '14FT Open Body';
    const maxTons = TRUCK_MAX_TONS[chosenVehicle] || 28;
    const weight = Number(loadWeightTons) || 8;
    if (weight > maxTons) {
      return res.status(400).json({
        message: `${chosenVehicle} supports a maximum load of ${maxTons} Tons. Please select a larger truck or reduce weight.`,
      });
    }
    const estDistance = await estimateRouteDistanceKm(origin, destination, originCoords, destinationCoords);
    const baseDistanceCharge = Math.round(estDistance * 58);
    const weightCharge = Math.round(weight * 320);
    const estFare = Math.round((baseDistanceCharge + weightCharge) / 100) * 100;
    const bill = computeTripBill(
      { distanceKm: estDistance, loadWeightTons: weight, fareAmount: estFare, weightCharge },
      settings.globalCommissionRate
    );

    const trip = await repos.trips.create({
      bookingCode: `K3-LD-2026-${Math.floor(1100 + Math.random() * 8800)}`,
      origin,
      destination,
      customerName,
      customerPhone,
      driverName: 'Pending Assignment',
      vehicleType: vehicleType || '14FT Open Body',
      loadWeightTons: weight,
      material: material || 'General Commercial Cargo',
      distanceKm: estDistance,
      pickupOtp: String(Math.floor(1000 + Math.random() * 9000)),
      dropOtp: String(Math.floor(1000 + Math.random() * 9000)),
      ...bill,
      status: 'pending',
      notes: notes || 'Booked via K3 Rides public website',
    });
    return res.status(201).json(enrichTrip(trip, settings.globalCommissionRate));
  } catch (err) {
    return res.status(500).json({ message: 'Booking failed', error: err.message });
  }
});

router.get('/', protect, async (req, res) => {
  try {
    const status = String(req.query.status || 'all').toLowerCase();
    const [trips, settings] = await Promise.all([
      repos.trips.findAll((t) => (status === 'all' ? true : t.status === status)),
      getGlobalSettings(),
    ]);
    return res.json(trips.map((t) => enrichTrip(t, settings.globalCommissionRate)));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load trips', error: err.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const { origin, destination, originCoords, destinationCoords, customerName, customerPhone, driverName, vehicleType, loadWeightTons, material, fareAmount, status, notes } = req.body || {};
    if (!origin || !destination || !customerName || !fareAmount) {
      return res.status(400).json({ message: 'Origin, destination, customer name, and fare are required' });
    }
    const settings = await getGlobalSettings();
    const distanceKm = await estimateRouteDistanceKm(origin, destination, originCoords, destinationCoords);
    const weight = Number(loadWeightTons) || 10;
    const bill = computeTripBill(
      { distanceKm, loadWeightTons: weight, fareAmount: Number(fareAmount) },
      settings.globalCommissionRate
    );

    const trip = await repos.trips.create({
      bookingCode: `K3-LD-2026-${Math.floor(1100 + Math.random() * 8800)}`,
      origin,
      destination,
      customerName,
      customerPhone: customerPhone || '+91 98200 00000',
      driverName: driverName || 'Pending Assignment',
      vehicleType: vehicleType || '20FT Container',
      loadWeightTons: weight,
      material: material || 'Commercial Freight',
      distanceKm,
      pickupOtp: String(Math.floor(1000 + Math.random() * 9000)),
      dropOtp: String(Math.floor(1000 + Math.random() * 9000)),
      ...bill,
      status: status || 'live',
      notes: notes || '',
    });
    return res.status(201).json(enrichTrip(trip, settings.globalCommissionRate));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create trip', error: err.message });
  }
});

// Admin: Mark customer payment received (offline/cash)
router.post('/:id/mark-customer-paid', protect, async (req, res) => {
  try {
    const method = String(req.body?.method || 'Cash on Delivery');
    const [trip, settings] = await Promise.all([repos.trips.findById(req.params.id), getGlobalSettings()]);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (trip.customerPaymentStatus === 'paid') {
      return res.status(400).json({ message: 'Customer payment already marked paid.' });
    }

    const bill = computeTripBill(trip, settings.globalCommissionRate);
    const paymentRef = `PAY-K3-${Math.floor(100000 + Math.random() * 900000)}`;
    const updated = await repos.trips.updateById(trip._id, {
      ...bill,
      customerPaymentStatus: 'paid',
      customerPaymentMethod: method,
      customerPaidAt: new Date().toISOString(),
      paymentRef,
    });

    await repos.walletTransactions.create({
      referenceId: paymentRef,
      partyName: trip.customerName,
      category: 'Commission Fee',
      type: 'credit',
      amount: bill.commissionAmount,
      status: 'settled',
      note: `${bill.commissionRate}% fee collected (${method}) on ${trip.bookingCode}`,
    });

    await updateGlobalSettings({
      feesCollectedTotal: Number(settings.feesCollectedTotal || 0) + bill.commissionAmount,
      adminWalletBalance: Number((Number(settings.adminWalletBalance || 0) + bill.commissionAmount).toFixed(2)),
    });

    return res.json(enrichTrip(updated, settings.globalCommissionRate));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to mark paid', error: err.message });
  }
});

// Admin: Release Driver Payout (logs debit in Wallet & Ledger)
router.post('/:id/pay-driver', protect, async (req, res) => {
  try {
    const [trip, settings] = await Promise.all([repos.trips.findById(req.params.id), getGlobalSettings()]);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (!trip.driverName || trip.driverName === 'Pending Assignment') {
      return res.status(400).json({ message: 'Assign a driver before releasing payout.' });
    }
    if (trip.driverPayoutStatus === 'paid') {
      return res.status(400).json({ message: 'Driver payout has already been released.' });
    }

    const method = String(req.body?.method || 'Cash on Delivery').trim() || 'Cash on Delivery';
    const bill = computeTripBill(trip, settings.globalCommissionRate);
    const payoutRef = `OUT-K3-${Math.floor(100000 + Math.random() * 900000)}`;
    const updated = await repos.trips.updateById(trip._id, {
      ...bill,
      driverPayoutStatus: 'paid',
      driverPayoutMethod: method,
      driverPaidAt: new Date().toISOString(),
      driverPayoutRef: payoutRef,
    });

    await repos.walletTransactions.create({
      referenceId: payoutRef,
      partyName: trip.driverName,
      category: 'Payout',
      type: 'debit',
      amount: bill.driverPayoutAmount,
      status: 'settled',
      note: `Driver net payout for ${trip.bookingCode} via ${method} (after ₹${bill.commissionAmount} K3 fee)`,
    });

    return res.json({
      message: `Released ₹${bill.driverPayoutAmount.toLocaleString('en-IN')} payout to ${trip.driverName}`,
      trip: enrichTrip(updated, settings.globalCommissionRate),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to release driver payout', error: err.message });
  }
});

router.patch('/:id/status', protect, async (req, res) => {
  try {
    const { status, driverName, notes } = req.body || {};
    const updates = {};
    if (status !== undefined) {
      if (!['live', 'pending', 'completed', 'cancelled'].includes(status)) {
        return res.status(400).json({ message: 'Invalid trip status' });
      }
      updates.status = status;
    }
    if (driverName !== undefined) updates.driverName = driverName;
    if (notes !== undefined) updates.notes = notes;
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No updates provided' });
    }
    const [updated, settings] = await Promise.all([
      repos.trips.updateById(req.params.id, updates),
      getGlobalSettings(),
    ]);
    if (!updated) return res.status(404).json({ message: 'Trip not found' });
    return res.json(enrichTrip(updated, settings.globalCommissionRate));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update trip', error: err.message });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const deleted = await repos.trips.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Trip not found' });
    return res.json({ message: 'Trip deleted' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete trip', error: err.message });
  }
});

module.exports = router;
