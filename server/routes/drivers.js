const express = require('express');
const bcrypt = require('bcryptjs');
const { repos, getGlobalSettings } = require('../utils/dataStore');
const { computeTripBill } = require('../utils/billing');
const { protect, protectDriver, generateDriverToken } = require('../middleware/auth');
const { verifyAndConsumeOtp } = require('../utils/otpService');
const { uploadKycDocuments } = require('../utils/cloudinaryUpload');

const router = express.Router();

function sanitizeDriver(d) {
  if (!d) return null;
  const { passwordHash, ...safe } = d;
  return { ...safe, hasPortalPassword: Boolean(passwordHash) };
}

function sanitizeTripForDriver(t) {
  if (!t) return null;
  const { pickupOtp, dropOtp, ...safe } = t;
  return safe;
}

function normalizePhone(p) {
  return String(p || '').replace(/[^\d]/g, '').slice(-10);
}

function getCapacityForType(vehicleType) {
  const t = String(vehicleType || '');
  if (t.includes('32FT')) return 28;
  if (t.includes('20FT')) return 18;
  if (t.includes('17FT')) return 12;
  return 9;
}

async function syncDriverVehicle(driver, rcStatus = 'pending', vehicleModel = '') {
  try {
    const plateNumber = String(driver.vehiclePlate || '').trim().toUpperCase();
    if (!plateNumber) return null;

    const existing = await repos.vehicles.findOne(
      (v) => String(v.plateNumber || '').toUpperCase() === plateNumber,
      { plateNumber }
    );

    if (existing) {
      return repos.vehicles.updateById(existing._id, {
        rcStatus,
        assignedDriver: driver.name,
        rcNumber: driver.rcNumber || existing.rcNumber,
      });
    }

    return repos.vehicles.create({
      plateNumber,
      type: driver.vehicleType || '20FT Container',
      model: vehicleModel || 'Driver-Owned Truck',
      capacityTons: getCapacityForType(driver.vehicleType),
      ownerName: driver.name,
      rcNumber: String(driver.rcNumber || '').trim().toUpperCase(),
      rcStatus,
      insuranceValidTill: '2027-12-31',
      status: 'available',
      assignedDriver: driver.name,
    });
  } catch (err) {
    console.warn('[VehicleSync] Could not sync driver vehicle:', err.message);
    return null;
  }
}

// POST /api/drivers/register (Public driver onboarding with KYC documents + optional login password)
router.post('/register', async (req, res) => {
  try {
    const {
      name,
      phone,
      email,
      password,
      otp,
      city,
      aadhaarNumber,
      licenseNumber,
      rcNumber,
      vehicleType,
      vehiclePlate,
      documents,
    } = req.body || {};

    if (!name || !phone || !email || !aadhaarNumber || !licenseNumber || !rcNumber || !vehiclePlate) {
      return res.status(400).json({
        message: 'Name, phone, email, Aadhaar number, Driving License, RC number, and vehicle plate are required.',
      });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({
        message: 'Please create a portal password (minimum 6 characters) so you can log in later.',
      });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    if (otp && String(otp).trim()) {
      const otpCheck = await verifyAndConsumeOtp({
        email: normalizedEmail,
        purpose: 'register_driver',
        otp,
      });
      if (!otpCheck.valid) {
        return res.status(400).json({ message: otpCheck.message });
      }
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const savedDocuments = await uploadKycDocuments(documents);

    const driver = await repos.drivers.create({
      name: String(name).trim(),
      phone: String(phone).trim(),
      email: normalizedEmail,
      passwordHash,
      city: String(city || 'Mumbai').trim(),
      aadhaarNumber: String(aadhaarNumber).trim(),
      licenseNumber: String(licenseNumber).trim().toUpperCase(),
      rcNumber: String(rcNumber).trim().toUpperCase(),
      vehicleType: vehicleType || '20FT Container',
      vehiclePlate: String(vehiclePlate).trim().toUpperCase(),
      kycStatus: 'pending',
      gpsLive: false,
      rating: 4.5,
      completedTrips: 0,
      isBlocked: false,
      rejectionReason: '',
      currentLocation: `${city || 'Mumbai'} Transport Hub`,
      documents: savedDocuments,
    });

    const syncedVehicle = await syncDriverVehicle(driver, 'pending', req.body?.vehicleModel);

    return res.status(201).json({
      message: 'Driver registration submitted! Your vehicle and KYC documents are pending Admin verification.',
      driver: sanitizeDriver(driver),
      vehicle: syncedVehicle,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Driver registration failed', error: err.message });
  }
});

// POST /api/drivers/login (Public Driver Portal Login using email OR phone + password)
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body || {};
    if (!identifier || !password) {
      return res.status(400).json({ message: 'Phone/email and password are required.' });
    }
    const raw = String(identifier).trim().toLowerCase();
    const digits = normalizePhone(raw);

    const allDrivers = await repos.drivers.findAll();
    const driver = allDrivers.find(
      (d) =>
        (d.email && d.email.toLowerCase() === raw) ||
        (digits.length >= 10 && normalizePhone(d.phone) === digits)
    );

    if (!driver) {
      return res.status(401).json({ message: 'No driver account found with that email or phone.' });
    }
    if (!driver.passwordHash) {
      return res.status(401).json({
        message: 'Driver portal password is not set yet. Ask Admin to set a password in Driver KYC.',
      });
    }
    const ok = await bcrypt.compare(String(password), driver.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: 'Incorrect password. Please try again.' });
    }
    if (driver.isBlocked) {
      return res.status(403).json({ message: 'Your driver account is currently suspended.' });
    }

    const token = generateDriverToken(driver);
    return res.json({ token, driver: sanitizeDriver(driver) });
  } catch (err) {
    return res.status(500).json({ message: 'Driver login failed', error: err.message });
  }
});

// GET /api/drivers/me/dashboard (Authenticated Driver Portal Dashboard)
router.get('/me/dashboard', protectDriver, async (req, res) => {
  try {
    const [driver, settings, allTrips] = await Promise.all([
      repos.drivers.findById(req.driver.id),
      getGlobalSettings(),
      repos.trips.findAll(),
    ]);
    if (!driver) return res.status(404).json({ message: 'Driver not found' });

    const myTrips = allTrips
      .filter((t) => String(t.driverName || '').toLowerCase() === String(driver.name || '').toLowerCase())
      .map((t) => sanitizeTripForDriver({ ...t, ...computeTripBill(t, settings.globalCommissionRate) }));

    const activeTrips = myTrips.filter((t) => t.status === 'live' || t.status === 'pending').length;
    const completedTrips = myTrips.filter((t) => t.status === 'completed').length;
    const totalPaidEarnings = myTrips
      .filter((t) => t.status !== 'cancelled' && t.driverPayoutStatus === 'paid')
      .reduce((acc, t) => acc + Number(t.driverPayoutAmount || 0), 0);
    const pendingPayout = myTrips
      .filter((t) => t.status !== 'cancelled' && t.driverPayoutStatus !== 'paid')
      .reduce((acc, t) => acc + Number(t.driverPayoutAmount || 0), 0);
    const totalCommissionDeducted = myTrips
      .filter((t) => t.status !== 'cancelled')
      .reduce((acc, t) => acc + Number(t.commissionAmount || 0), 0);

    // Unassigned pending loads available for verified drivers to accept
    const availableLoads = allTrips
      .filter(
        (t) =>
          t.status === 'pending' &&
          (!t.driverName || t.driverName === 'Pending Assignment')
      )
      .map((t) => sanitizeTripForDriver({ ...t, ...computeTripBill(t, settings.globalCommissionRate) }));

    return res.json({
      driver: sanitizeDriver(driver),
      stats: {
        totalTrips: myTrips.length,
        activeTrips,
        completedTrips,
        totalPaidEarnings,
        pendingPayout,
        totalCommissionDeducted,
        availableCount: availableLoads.length,
      },
      availableLoads,
      trips: myTrips,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load driver dashboard', error: err.message });
  }
});

// PATCH /api/drivers/me/gps (Driver toggles live GPS sharing, location & optional lat/lng)
router.patch('/me/gps', protectDriver, async (req, res) => {
  try {
    const updates = {};
    if (req.body.gpsLive !== undefined) updates.gpsLive = Boolean(req.body.gpsLive);
    if (req.body.currentLocation !== undefined) updates.currentLocation = String(req.body.currentLocation).trim();
    if (req.body.lat !== undefined && req.body.lng !== undefined) {
      const lat = Number(req.body.lat);
      const lng = Number(req.body.lng);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        updates.gpsCoords = { lat, lng };
      }
    }
    const updated = await repos.drivers.updateById(req.driver.id, updates);
    if (!updated) return res.status(404).json({ message: 'Driver not found' });
    return res.json(sanitizeDriver(updated));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update GPS', error: err.message });
  }
});

// POST /api/drivers/me/trips/:tripId/accept (Verified driver claims an unassigned pending load)
router.post('/me/trips/:tripId/accept', protectDriver, async (req, res) => {
  try {
    const [driver, trip, settings] = await Promise.all([
      repos.drivers.findById(req.driver.id),
      repos.trips.findById(req.params.tripId),
      getGlobalSettings(),
    ]);
    if (!driver) return res.status(404).json({ message: 'Driver not found' });
    if (driver.isBlocked) {
      return res.status(403).json({ message: 'Your account is suspended and cannot accept loads.' });
    }
    if (driver.kycStatus !== 'approved') {
      return res.status(403).json({
        message: 'Only KYC-verified drivers can accept loads. Please wait for Admin approval.',
      });
    }
    if (!trip) return res.status(404).json({ message: 'Load booking not found.' });
    if (trip.status !== 'pending' || (trip.driverName && trip.driverName !== 'Pending Assignment')) {
      return res.status(409).json({
        message: 'This load has already been accepted or assigned to another driver.',
      });
    }

    const bill = computeTripBill(trip, settings.globalCommissionRate);
    const updated = await repos.trips.updateById(trip._id, {
      ...bill,
      driverName: driver.name,
      pickupOtp: trip.pickupOtp || String(Math.floor(1000 + Math.random() * 9000)),
      dropOtp: trip.dropOtp || String(Math.floor(1000 + Math.random() * 9000)),
      status: 'pending',
    });

    return res.json({
      message: `Load ${trip.bookingCode} accepted! Ask customer for Pickup OTP when you arrive.`,
      trip: sanitizeTripForDriver(updated),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Could not accept load', error: err.message });
  }
});

// PATCH /api/drivers/me/trips/:tripId/status (Driver starts or delivers assigned trip with Customer OTP)
router.patch('/me/trips/:tripId/status', protectDriver, async (req, res) => {
  try {
    const { status, otp } = req.body || {};
    if (!['live', 'completed'].includes(status)) {
      return res.status(400).json({ message: 'Drivers can only mark a trip live or completed.' });
    }
    const driver = await repos.drivers.findById(req.driver.id);
    const trip = await repos.trips.findById(req.params.tripId);
    if (!trip || !driver) return res.status(404).json({ message: 'Trip or driver not found' });
    if (String(trip.driverName || '').toLowerCase() !== String(driver.name || '').toLowerCase()) {
      return res.status(403).json({ message: 'This trip is not assigned to you.' });
    }

    const enteredOtp = String(otp || '').trim();
    if (status === 'live' && trip.pickupOtp && enteredOtp !== String(trip.pickupOtp)) {
      return res.status(400).json({
        message: 'Invalid Pickup OTP. Ask the customer for their 4-digit Pickup OTP.',
      });
    }
    if (status === 'completed' && trip.dropOtp && enteredOtp !== String(trip.dropOtp)) {
      return res.status(400).json({
        message: 'Invalid Drop OTP. Ask the customer for their 4-digit Delivery/Drop OTP.',
      });
    }

    const updated = await repos.trips.updateById(trip._id, { status });
    return res.json(sanitizeTripForDriver(updated));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update trip status', error: err.message });
  }
});

// GET /api/drivers (Admin)
router.get('/', protect, async (req, res) => {
  try {
    const status = String(req.query.status || 'all').toLowerCase();
    const drivers = await repos.drivers.findAll((d) => {
      if (status === 'all') return true;
      return d.kycStatus === status;
    });
    return res.json(drivers.map(sanitizeDriver));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch drivers', error: err.message });
  }
});

// POST /api/drivers (Admin)
router.post('/', protect, async (req, res) => {
  try {
    const { name, phone, email, password, city, aadhaarNumber, licenseNumber, rcNumber, vehicleType, vehiclePlate } = req.body || {};
    if (!name || !phone || !aadhaarNumber || !licenseNumber || !rcNumber || !vehiclePlate) {
      return res.status(400).json({ message: 'All required driver KYC fields must be filled' });
    }
    const passwordHash = password && String(password).length >= 6 ? await bcrypt.hash(String(password), 10) : '';
    const driver = await repos.drivers.create({
      name,
      phone,
      email: email || '',
      passwordHash,
      city: city || 'Mumbai',
      aadhaarNumber,
      licenseNumber,
      rcNumber,
      vehicleType: vehicleType || '14FT Open Body',
      vehiclePlate: vehiclePlate.toUpperCase(),
      kycStatus: 'pending',
      gpsLive: false,
      rating: 4.5,
      completedTrips: 0,
      isBlocked: false,
      rejectionReason: '',
      currentLocation: `${city || 'Mumbai'} Transport Hub`,
    });
    await syncDriverVehicle(driver, 'pending', req.body?.vehicleModel);
    return res.status(201).json(sanitizeDriver(driver));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create driver', error: err.message });
  }
});

// PATCH /api/drivers/:id/set-password (Admin sets/resets portal login password for a driver)
router.patch('/:id/set-password', protect, async (req, res) => {
  try {
    const password = String(req.body?.password || '');
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const updated = await repos.drivers.updateById(req.params.id, { passwordHash });
    if (!updated) return res.status(404).json({ message: 'Driver not found' });
    return res.json({ message: `Portal password updated for ${updated.name}`, driver: sanitizeDriver(updated) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to set password', error: err.message });
  }
});

// PATCH /api/drivers/:id/kyc (Admin)
router.patch('/:id/kyc', protect, async (req, res) => {
  try {
    const { status, rejectionReason } = req.body || {};
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ message: 'Invalid KYC status' });
    }
    const updated = await repos.drivers.updateById(req.params.id, {
      kycStatus: status,
      rejectionReason: status === 'rejected' ? rejectionReason || 'Document mismatch' : '',
    });
    if (!updated) return res.status(404).json({ message: 'Driver not found' });
    const rcStatus = status === 'approved' ? 'verified' : status === 'rejected' ? 'rejected' : 'pending';
    await syncDriverVehicle(updated, rcStatus);
    return res.json(sanitizeDriver(updated));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update KYC', error: err.message });
  }
});

// PATCH /api/drivers/:id (Admin)
router.patch('/:id', protect, async (req, res) => {
  try {
    const allowed = ['gpsLive', 'isBlocked', 'currentLocation', 'vehicleType', 'vehiclePlate', 'city', 'phone'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    const updated = await repos.drivers.updateById(req.params.id, updates);
    if (!updated) return res.status(404).json({ message: 'Driver not found' });
    return res.json(sanitizeDriver(updated));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update driver', error: err.message });
  }
});

// DELETE /api/drivers/:id (Admin)
router.delete('/:id', protect, async (req, res) => {
  try {
    const deleted = await repos.drivers.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Driver not found' });
    return res.json({ message: 'Driver removed', driver: sanitizeDriver(deleted) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete driver', error: err.message });
  }
});

module.exports = router;
