const express = require('express');
const { repos } = require('../utils/dataStore');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/public', async (_req, res) => {
  try {
    const banners = await repos.banners.findAll((b) => b.active);
    return res.json(banners);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch banners', error: err.message });
  }
});

router.get('/', protect, async (_req, res) => {
  try {
    const banners = await repos.banners.findAll();
    return res.json(banners);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch banners', error: err.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const { title, subtitle, placement, imageUrl, ctaLabel, ctaUrl, active } = req.body || {};
    if (!title) return res.status(400).json({ message: 'Banner title is required' });
    const banner = await repos.banners.create({
      title,
      subtitle: subtitle || '',
      placement: placement || 'Home Hero',
      imageUrl: imageUrl || '/images/hero-fleet.jpg',
      ctaLabel: ctaLabel || 'Learn More',
      ctaUrl: ctaUrl || '/#book-load',
      active: active !== false,
      impressions: 0,
      clicks: 0,
    });
    return res.status(201).json(banner);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create banner', error: err.message });
  }
});

router.patch('/:id', protect, async (req, res) => {
  try {
    const updated = await repos.banners.updateById(req.params.id, req.body || {});
    if (!updated) return res.status(404).json({ message: 'Banner not found' });
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update banner', error: err.message });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const deleted = await repos.banners.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Banner not found' });
    return res.json({ message: 'Banner deleted' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete banner', error: err.message });
  }
});

module.exports = router;
