const express = require('express');
const { repos, getGlobalSettings } = require('../utils/dataStore');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, async (_req, res) => {
  try {
    const [plans, settings] = await Promise.all([
      repos.subscriptions.findAll(),
      getGlobalSettings(),
    ]);
    return res.json({
      plans,
      subscriptionRevenueTotal: settings.subscriptionRevenueTotal,
      totalActiveSubscribers: plans.reduce((acc, p) => acc + (Number(p.activeSubscribers) || 0), 0),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load subscriptions', error: err.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const { name, audience, price, durationDays, features, badge } = req.body || {};
    if (!name || price === undefined) {
      return res.status(400).json({ message: 'Plan name and price are required' });
    }
    const plan = await repos.subscriptions.create({
      name,
      audience: audience || 'Driver',
      price: Number(price),
      durationDays: Number(durationDays) || 30,
      activeSubscribers: 0,
      features: Array.isArray(features)
        ? features
        : String(features || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
      badge: badge || '',
      active: true,
    });
    return res.status(201).json(plan);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create plan', error: err.message });
  }
});

router.patch('/:id', protect, async (req, res) => {
  try {
    const updated = await repos.subscriptions.updateById(req.params.id, req.body || {});
    if (!updated) return res.status(404).json({ message: 'Plan not found' });
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update plan', error: err.message });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const deleted = await repos.subscriptions.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Plan not found' });
    return res.json({ message: 'Plan deleted' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete plan', error: err.message });
  }
});

module.exports = router;
