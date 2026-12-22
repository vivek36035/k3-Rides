const express = require('express');
const { repos, getGlobalSettings, updateGlobalSettings } = require('../utils/dataStore');
const { getDBStatus } = require('../config/db');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Public summary stats for homepage
router.get('/public/summary', async (_req, res) => {
  try {
    const [drivers, customers, trips, banners, subscriptions] = await Promise.all([
      repos.drivers.findAll(),
      repos.customers.findAll(),
      repos.trips.findAll(),
      repos.banners.findAll((b) => b.active),
      repos.subscriptions.findAll((s) => s.active),
    ]);
    return res.json({
      verifiedDrivers: drivers.length,
      activeShippers: customers.filter((c) => c.status === 'active').length,
      totalTripsCompleted: trips.filter((t) => t.status === 'completed').length + 1240,
      liveTrips: trips.filter((t) => t.status === 'live').length,
      banners,
      subscriptions,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load summary', error: err.message });
  }
});

// GET /api/admin/dashboard
router.get('/dashboard', protect, async (_req, res) => {
  try {
    const [drivers, customers, trips, vehicles, settings, txns] = await Promise.all([
      repos.drivers.findAll(),
      repos.customers.findAll(),
      repos.trips.findAll(),
      repos.vehicles.findAll(),
      getGlobalSettings(),
      repos.walletTransactions.findAll(),
    ]);

    const pendingDrivers = drivers.filter((d) => d.kycStatus === 'pending').length;
    const liveGpsDrivers = drivers.filter((d) => d.gpsLive).length;
    const activeCustomers = customers.filter((c) => c.status === 'active').length;
    const blockedCustomers = customers.filter((c) => c.status === 'blocked' || c.status === 'suspended').length;
    const blockedDrivers = drivers.filter((d) => d.isBlocked).length;
    const activeTrips = trips.filter((t) => t.status === 'live' || t.status === 'pending').length;
    const liveTripsCount = trips.filter((t) => t.status === 'live').length;

    return res.json({
      systemStatus: 'System Live & Operational',
      syncStatus: 'STATUS: LIVE SYNC',
      db: getDBStatus(),
      stats: {
        totalDrivers: drivers.length,
        pendingDrivers,
        liveGpsDrivers,
        activeCustomers,
        activeTrips,
        liveTripsCount,
        blockedAccounts: blockedCustomers + blockedDrivers,
        totalVehicles: vehicles.length,
      },
      ledger: {
        pendingDues: settings.pendingK3Dues,
        feesCollected: settings.feesCollectedTotal,
        subscriptionRevenue: settings.subscriptionRevenueTotal,
        adminWallet: settings.adminWalletBalance,
        globalCommission: settings.globalCommissionRate,
      },
      pendingDriverProfiles: drivers.filter((d) => d.kycStatus === 'pending'),
      recentTransactions: txns.slice(0, 6),
      recentTrips: trips.slice(0, 5),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load dashboard', error: err.message });
  }
});

// GET /api/admin/search?q=
router.get('/search', protect, async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) return res.json({ drivers: [], customers: [], trips: [] });

    const [drivers, customers, trips] = await Promise.all([
      repos.drivers.findAll(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.phone.toLowerCase().includes(q) ||
          d.vehiclePlate.toLowerCase().includes(q) ||
          d.city.toLowerCase().includes(q)
      ),
      repos.customers.findAll(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.company.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q)
      ),
      repos.trips.findAll(
        (t) =>
          t.bookingCode.toLowerCase().includes(q) ||
          t.origin.toLowerCase().includes(q) ||
          t.destination.toLowerCase().includes(q) ||
          t.customerName.toLowerCase().includes(q)
      ),
    ]);

    return res.json({
      drivers: drivers.slice(0, 5),
      customers: customers.slice(0, 5),
      trips: trips.slice(0, 5),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Search failed', error: err.message });
  }
});

// GET /api/admin/commission
router.get('/commission', protect, async (_req, res) => {
  try {
    const settings = await getGlobalSettings();
    return res.json({
      globalCommissionRate: settings.globalCommissionRate,
      feesCollectedTotal: settings.feesCollectedTotal,
      pendingK3Dues: settings.pendingK3Dues,
      categoryCommissions: settings.categoryCommissions || [],
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load commission settings', error: err.message });
  }
});

// PUT /api/admin/commission
router.put('/commission', protect, async (req, res) => {
  try {
    const { globalCommissionRate, categoryCommissions } = req.body || {};
    const updates = {};
    if (globalCommissionRate !== undefined) {
      const rate = Number(globalCommissionRate);
      if (Number.isNaN(rate) || rate < 0 || rate > 25) {
        return res.status(400).json({ message: 'Commission rate must be between 0% and 25%' });
      }
      updates.globalCommissionRate = rate;
    }
    if (Array.isArray(categoryCommissions)) {
      updates.categoryCommissions = categoryCommissions;
    }
    const updated = await updateGlobalSettings(updates);
    return res.json({
      globalCommissionRate: updated.globalCommissionRate,
      feesCollectedTotal: updated.feesCollectedTotal,
      pendingK3Dues: updated.pendingK3Dues,
      categoryCommissions: updated.categoryCommissions,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update commission', error: err.message });
  }
});

// GET /api/admin/wallet
router.get('/wallet', protect, async (_req, res) => {
  try {
    const [settings, transactions] = await Promise.all([
      getGlobalSettings(),
      repos.walletTransactions.findAll(),
    ]);
    return res.json({
      summary: {
        adminWalletBalance: settings.adminWalletBalance,
        pendingK3Dues: settings.pendingK3Dues,
        feesCollectedTotal: settings.feesCollectedTotal,
        subscriptionRevenueTotal: settings.subscriptionRevenueTotal,
        globalCommissionRate: settings.globalCommissionRate,
      },
      transactions,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load wallet ledger', error: err.message });
  }
});

// POST /api/admin/wallet/transactions
router.post('/wallet/transactions', protect, async (req, res) => {
  try {
    const { partyName, category, type, amount, note, settlePendingDues } = req.body || {};
    const numericAmount = Number(amount);
    if (!partyName || Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Party name and positive amount are required' });
    }

    const txn = await repos.walletTransactions.create({
      referenceId: `TXN-K3-${Math.floor(1000 + Math.random() * 9000)}`,
      partyName,
      category: category || 'Adjustment',
      type: type === 'debit' ? 'debit' : 'credit',
      amount: numericAmount,
      status: 'settled',
      note: note || 'Manual ledger entry by Admin',
    });

    const settings = await getGlobalSettings();
    const updates = {};
    if (settlePendingDues) {
      updates.pendingK3Dues = Math.max(0, Number(settings.pendingK3Dues || 0) - numericAmount);
      updates.adminWalletBalance = Number((Number(settings.adminWalletBalance || 0) + numericAmount).toFixed(2));
      updates.feesCollectedTotal = Number(settings.feesCollectedTotal || 0) + numericAmount;
    } else if (type === 'credit') {
      updates.adminWalletBalance = Number((Number(settings.adminWalletBalance || 0) + numericAmount).toFixed(2));
      if (category === 'Commission Fee') {
        updates.feesCollectedTotal = Number(settings.feesCollectedTotal || 0) + numericAmount;
      }
      if (category === 'Subscription') {
        updates.subscriptionRevenueTotal = Number(settings.subscriptionRevenueTotal || 0) + numericAmount;
      }
    } else {
      updates.adminWalletBalance = Math.max(0, Number((Number(settings.adminWalletBalance || 0) - numericAmount).toFixed(2)));
    }

    const updatedSettings = await updateGlobalSettings(updates);
    return res.status(201).json({ transaction: txn, summary: updatedSettings });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create transaction', error: err.message });
  }
});

// GET /api/admin/settings
router.get('/settings', protect, async (_req, res) => {
  try {
    const settings = await getGlobalSettings();
    return res.json({ settings, db: getDBStatus() });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch settings', error: err.message });
  }
});

// PUT /api/admin/settings
router.put('/settings', protect, async (req, res) => {
  try {
    const allowed = [
      'companyName',
      'brandName',
      'tagline',
      'supportEmail',
      'supportPhone',
      'globalCommissionRate',
      'autoApproveVerifiedRc',
      'liveGpsIntervalSec',
      'notifications',
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body && req.body[key] !== undefined) updates[key] = req.body[key];
    }
    const settings = await updateGlobalSettings(updates);
    return res.json({ settings, db: getDBStatus() });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to save settings', error: err.message });
  }
});

module.exports = router;
