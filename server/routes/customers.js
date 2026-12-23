const express = require('express');
const bcrypt = require('bcryptjs');
const { repos, getGlobalSettings } = require('../utils/dataStore');
const { computeTripBill } = require('../utils/billing');
const { estimateRouteDistanceKm } = require('../utils/distance');
const { protect, protectCustomer, generateCustomerToken } = require('../middleware/auth');
const { verifyAndConsumeOtp } = require('../utils/otpService');

const router = express.Router();

function sanitizeCustomer(c) {
  if (!c) return null;
  const { passwordHash, ...safe } = c;
  return { ...safe, hasPortalPassword: Boolean(passwordHash) };
}

function normalizePhone(p) {
  return String(p || '').replace(/[^\d]/g, '').slice(-10);
}

// POST /api/customers/register (Public Customer Registration - Email OTP optional for now)
router.post('/register', async (req, res) => {
  try {
    const { name, company, phone, email, password, otp, city, gstNumber } = req.body || {};
    if (!name || !phone || !email || !password) {
      return res.status(400).json({ message: 'Name, phone, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await repos.customers.findOne(
      (c) => String(c.email || '').toLowerCase() === normalizedEmail,
      { email: normalizedEmail }
    );
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists. Please sign in.' });
    }

    const otpCheck = await verifyAndConsumeOtp({
      email: normalizedEmail,
      purpose: 'register_customer',
      otp,
    });
    if (!otpCheck.valid) {
      return res.status(400).json({ message: otpCheck.message });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const customer = await repos.customers.create({
      name: String(name).trim(),
      company: String(company || name).trim(),
      phone: String(phone).trim(),
      email: normalizedEmail,
      passwordHash,
      city: String(city || 'Mumbai').trim(),
      gstNumber: String(gstNumber || '').trim().toUpperCase(),
      status: 'active',
      totalBookings: 0,
      totalSpend: 0,
    });

    const token = generateCustomerToken(customer);
    return res.status(201).json({
      message: 'Account created! Welcome to K3 Rides.',
      token,
      customer: sanitizeCustomer(customer),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Customer registration failed', error: err.message });
  }
});

// POST /api/customers/login (Public Customer Login)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const customer = await repos.customers.findOne(
      (c) => String(c.email || '').toLowerCase() === normalizedEmail,
      { email: normalizedEmail }
    );

    if (!customer) {
      return res.status(401).json({ message: 'No customer account found with that email.' });
    }
    if (!customer.passwordHash) {
      return res.status(401).json({ message: 'Password not set for this account yet. Please register a new account.' });
    }
    const valid = await bcrypt.compare(String(password), customer.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }
    if (customer.status === 'blocked' || customer.status === 'suspended') {
      return res.status(403).json({ message: 'Your account is currently suspended. Contact K3 support.' });
    }

    const token = generateCustomerToken(customer);
    return res.json({ token, customer: sanitizeCustomer(customer) });
  } catch (err) {
    return res.status(500).json({ message: 'Login failed', error: err.message });
  }
});

// GET /api/customers/me/dashboard (Authenticated Customer Dashboard)
router.get('/me/dashboard', protectCustomer, async (req, res) => {
  try {
    const [customer, settings, allTrips] = await Promise.all([
      repos.customers.findById(req.customer.id),
      getGlobalSettings(),
      repos.trips.findAll(),
    ]);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    if (customer.status === 'blocked' || customer.status === 'suspended') {
      return res.status(403).json({ message: 'Your account is currently suspended.' });
    }

    const custPhone = normalizePhone(customer.phone);
    const myTrips = allTrips
      .filter((t) => {
        if (t.customerId && String(t.customerId) === String(customer._id)) return true;
        if (custPhone.length >= 10 && normalizePhone(t.customerPhone) === custPhone) return true;
        return (
          String(t.customerName || '').toLowerCase() === String(customer.company || '').toLowerCase() ||
          String(t.customerName || '').toLowerCase() === String(customer.name || '').toLowerCase()
        );
      })
      .map((t) => ({ ...t, ...computeTripBill(t, settings.globalCommissionRate) }));

    const activeTrips = myTrips.filter((t) => t.status === 'live' || t.status === 'pending').length;
    const completedTrips = myTrips.filter((t) => t.status === 'completed').length;
    const totalPaid = myTrips
      .filter((t) => t.customerPaymentStatus === 'paid')
      .reduce((acc, t) => acc + Number(t.totalPayable || t.fareAmount || 0), 0);
    const pendingBill = myTrips
      .filter((t) => t.status !== 'cancelled' && t.customerPaymentStatus !== 'paid')
      .reduce((acc, t) => acc + Number(t.totalPayable || t.fareAmount || 0), 0);

    return res.json({
      customer: sanitizeCustomer(customer),
      stats: {
        totalBookings: myTrips.length,
        activeTrips,
        completedTrips,
        totalPaid,
        pendingBill,
      },
      trips: myTrips,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load dashboard', error: err.message });
  }
});

// POST /api/customers/me/trips (Authenticated quick booking)
router.post('/me/trips', protectCustomer, async (req, res) => {
  try {
    const [customer, settings] = await Promise.all([
      repos.customers.findById(req.customer.id),
      getGlobalSettings(),
    ]);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    if (customer.status === 'blocked' || customer.status === 'suspended') {
      return res.status(403).json({ message: 'Account suspended. Cannot create bookings.' });
    }

    const { origin, destination, originCoords, destinationCoords, vehicleType, loadWeightTons, material, notes } = req.body || {};
    if (!origin || !destination) {
      return res.status(400).json({ message: 'Pickup and drop cities are required.' });
    }

    const TRUCK_MAX_TONS = {
      '14FT Open Body': 9,
      '17FT Closed Truck': 12,
      '20FT Container': 18,
      '32FT Multi-Axle': 28,
    };
    const chosenVehicle = vehicleType || '20FT Container';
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
      origin: String(origin).trim(),
      destination: String(destination).trim(),
      customerId: String(customer._id),
      customerName: customer.company || customer.name,
      customerPhone: customer.phone,
      driverName: 'Pending Assignment',
      vehicleType: vehicleType || '20FT Container',
      loadWeightTons: weight,
      material: material || 'General Commercial Cargo',
      distanceKm: estDistance,
      pickupOtp: String(Math.floor(1000 + Math.random() * 9000)),
      dropOtp: String(Math.floor(1000 + Math.random() * 9000)),
      ...bill,
      status: 'pending',
      notes: notes || 'Booked via Customer Portal',
    });

    await repos.customers.updateById(customer._id, {
      totalBookings: Number(customer.totalBookings || 0) + 1,
      totalSpend: Number(customer.totalSpend || 0) + bill.totalPayable,
    });

    return res.status(201).json({ ...trip, ...bill });
  } catch (err) {
    return res.status(500).json({ message: 'Booking failed', error: err.message });
  }
});

// Admin: list all customers
router.get('/', protect, async (_req, res) => {
  try {
    const customers = await repos.customers.findAll();
    return res.json(customers.map(sanitizeCustomer));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load customers', error: err.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const { name, company, phone, email, city, gstNumber } = req.body || {};
    if (!name || !company || !phone || !email) {
      return res.status(400).json({ message: 'Name, company, phone, and email are required' });
    }
    const customer = await repos.customers.create({
      name,
      company,
      phone,
      email: email.toLowerCase(),
      passwordHash: '',
      city: city || 'Mumbai',
      gstNumber: gstNumber || '',
      status: 'active',
      totalBookings: 0,
      totalSpend: 0,
    });
    return res.status(201).json(sanitizeCustomer(customer));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create customer', error: err.message });
  }
});

router.patch('/:id/status', protect, async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['active', 'suspended', 'blocked'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    const updated = await repos.customers.updateById(req.params.id, { status });
    if (!updated) return res.status(404).json({ message: 'Customer not found' });
    return res.json(sanitizeCustomer(updated));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update customer status', error: err.message });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const deleted = await repos.customers.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Customer not found' });
    return res.json({ message: 'Customer deleted' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete customer', error: err.message });
  }
});

module.exports = router;
