const express = require('express');
const { repos } = require('../utils/dataStore');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, async (_req, res) => {
  try {
    const vehicles = await repos.vehicles.findAll();
    return res.json(vehicles);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch vehicles', error: err.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const { plateNumber, type, model, capacityTons, ownerName, rcNumber, insuranceValidTill, assignedDriver } = req.body || {};
    if (!plateNumber || !type || !model || !rcNumber) {
      return res.status(400).json({ message: 'Plate number, type, model, and RC number are required' });
    }
    const vehicle = await repos.vehicles.create({
      plateNumber: plateNumber.toUpperCase(),
      type,
      model,
      capacityTons: Number(capacityTons) || 12,
      ownerName: ownerName || 'K3 Fleet Pool',
      rcNumber: rcNumber.toUpperCase(),
      rcStatus: 'pending',
      insuranceValidTill: insuranceValidTill || '2027-12-31',
      status: 'available',
      assignedDriver: assignedDriver || 'Unassigned',
    });
    return res.status(201).json(vehicle);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to add vehicle', error: err.message });
  }
});

router.patch('/:id', protect, async (req, res) => {
  try {
    const allowed = ['rcStatus', 'status', 'assignedDriver', 'insuranceValidTill', 'capacityTons'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    const updated = await repos.vehicles.updateById(req.params.id, updates);
    if (!updated) return res.status(404).json({ message: 'Vehicle not found' });
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update vehicle', error: err.message });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const deleted = await repos.vehicles.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Vehicle not found' });
    return res.json({ message: 'Vehicle deleted' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete vehicle', error: err.message });
  }
});

module.exports = router;
