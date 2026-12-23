const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'operator'], default: 'admin' },
    phone: { type: String, default: '+91 98765 43210' },
  },
  { timestamps: true }
);

const driverSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true },
    email: { type: String, default: '' },
    passwordHash: { type: String, default: '' },
    city: { type: String, default: 'Mumbai' },
    aadhaarNumber: { type: String, required: true },
    licenseNumber: { type: String, required: true },
    rcNumber: { type: String, required: true },
    vehicleType: { type: String, default: '14FT Container' },
    vehiclePlate: { type: String, required: true },
    kycStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    gpsLive: { type: Boolean, default: false },
    rating: { type: Number, default: 4.8 },
    completedTrips: { type: Number, default: 0 },
    isBlocked: { type: Boolean, default: false },
    rejectionReason: { type: String, default: '' },
    currentLocation: { type: String, default: 'NH-48 Highway' },
    gpsCoords: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    documents: {
      aadhaarFileName: { type: String, default: '' },
      licenseFileName: { type: String, default: '' },
      rcFileName: { type: String, default: '' },
      aadhaarPreview: { type: String, default: '' },
      licensePreview: { type: String, default: '' },
      rcPreview: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    phone: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    passwordHash: { type: String, default: '' },
    city: { type: String, default: 'Delhi NCR' },
    gstNumber: { type: String, default: '' },
    status: { type: String, enum: ['active', 'suspended', 'blocked'], default: 'active' },
    totalBookings: { type: Number, default: 0 },
    totalSpend: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const vehicleSchema = new mongoose.Schema(
  {
    plateNumber: { type: String, required: true, unique: true, uppercase: true },
    type: { type: String, required: true },
    model: { type: String, required: true },
    capacityTons: { type: Number, required: true },
    ownerName: { type: String, required: true },
    rcNumber: { type: String, required: true },
    rcStatus: { type: String, enum: ['verified', 'pending', 'rejected'], default: 'pending' },
    insuranceValidTill: { type: String, required: true },
    status: { type: String, enum: ['available', 'on_trip', 'maintenance'], default: 'available' },
    assignedDriver: { type: String, default: 'Unassigned' },
  },
  { timestamps: true }
);

const tripSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, required: true, unique: true },
    origin: { type: String, required: true },
    destination: { type: String, required: true },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true },
    customerId: { type: String, default: '' },
    driverName: { type: String, default: 'Pending Assignment' },
    vehicleType: { type: String, required: true },
    loadWeightTons: { type: Number, default: 5 },
    material: { type: String, default: 'General Cargo' },
    fareAmount: { type: Number, required: true },
    baseDistanceCharge: { type: Number, default: 0 },
    weightCharge: { type: Number, default: 0 },
    gstRate: { type: Number, default: 5 },
    gstAmount: { type: Number, default: 0 },
    totalPayable: { type: Number, default: 0 },
    commissionRate: { type: Number, default: 2 },
    commissionAmount: { type: Number, default: 0 },
    driverPayoutAmount: { type: Number, default: 0 },
    customerPaymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
    customerPaymentMethod: { type: String, default: '' },
    customerPaidAt: { type: String, default: '' },
    paymentRef: { type: String, default: '' },
    razorpayOrderId: { type: String, default: '' },
    razorpayPaymentId: { type: String, default: '' },
    driverPayoutStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
    driverPayoutMethod: { type: String, default: '' },
    driverPaidAt: { type: String, default: '' },
    driverPayoutRef: { type: String, default: '' },
    pickupOtp: { type: String, default: '' },
    dropOtp: { type: String, default: '' },
    status: { type: String, enum: ['live', 'pending', 'completed', 'cancelled'], default: 'pending' },
    distanceKm: { type: Number, default: 320 },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    placement: { type: String, enum: ['Home Hero', 'Sidebar Promo', 'Driver App', 'Shipper Portal'], default: 'Home Hero' },
    imageUrl: { type: String, required: true },
    ctaLabel: { type: String, default: 'Book Now' },
    ctaUrl: { type: String, default: '/#book-load' },
    active: { type: Boolean, default: true },
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const subscriptionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    audience: { type: String, enum: ['Driver', 'Fleet Owner', 'Shipper'], default: 'Driver' },
    price: { type: Number, required: true },
    durationDays: { type: Number, default: 30 },
    activeSubscribers: { type: Number, default: 0 },
    features: [{ type: String }],
    badge: { type: String, default: '' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const walletTransactionSchema = new mongoose.Schema(
  {
    referenceId: { type: String, required: true },
    partyName: { type: String, required: true },
    category: { type: String, enum: ['Commission Fee', 'Subscription', 'Due Settlement', 'Payout', 'Adjustment'], required: true },
    type: { type: String, enum: ['credit', 'debit'], required: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ['settled', 'pending'], default: 'settled' },
    note: { type: String, default: '' },
  },
  { timestamps: true }
);

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    companyName: { type: String, default: 'K3 Transport Co.' },
    brandName: { type: String, default: 'K3 RIDES' },
    tagline: { type: String, default: 'We Drive Your Business' },
    supportEmail: { type: String, default: 'ops@k3rides.in' },
    supportPhone: { type: String, default: '+91 1800 123 4590' },
    globalCommissionRate: { type: Number, default: 2 },
    adminWalletBalance: { type: Number, default: 1.5 },
    pendingK3Dues: { type: Number, default: 10 },
    feesCollectedTotal: { type: Number, default: 1691 },
    subscriptionRevenueTotal: { type: Number, default: 499 },
    autoApproveVerifiedRc: { type: Boolean, default: false },
    liveGpsIntervalSec: { type: Number, default: 15 },
    categoryCommissions: [
      {
        vehicleCategory: String,
        ratePercent: Number,
        minFee: Number,
      },
    ],
    notifications: {
      kycAlertEmail: { type: Boolean, default: true },
      disputeSms: { type: Boolean, default: true },
      dailyLedgerReport: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

const otpSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    purpose: {
      type: String,
      enum: ['register_customer', 'register_driver', 'reset_customer', 'reset_driver', 'reset_admin'],
      required: true,
    },
    otpHash: { type: String, required: true },
    expiresAt: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    used: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = {
  User: mongoose.model('User', userSchema),
  Driver: mongoose.model('Driver', driverSchema),
  Customer: mongoose.model('Customer', customerSchema),
  Vehicle: mongoose.model('Vehicle', vehicleSchema),
  Trip: mongoose.model('Trip', tripSchema),
  Banner: mongoose.model('Banner', bannerSchema),
  Subscription: mongoose.model('Subscription', subscriptionSchema),
  WalletTransaction: mongoose.model('WalletTransaction', walletTransactionSchema),
  Setting: mongoose.model('Setting', settingSchema),
  OtpToken: mongoose.model('OtpToken', otpSchema),
};
