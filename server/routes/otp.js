const express = require('express');
const bcrypt = require('bcryptjs');
const { repos } = require('../utils/dataStore');
const { getSmtpConfig, sendOtpEmail, verifyOtpOnly, verifyAndConsumeOtp } = require('../utils/otpService');

const router = express.Router();

const ALLOWED_PURPOSES = [
  'register_customer',
  'register_driver',
  'reset_customer',
  'reset_driver',
  'reset_admin',
];

// GET /api/otp/status (Never leaks SMTP_USER or SMTP_PASS)
router.get('/status', (_req, res) => {
  return res.json({ configured: Boolean(getSmtpConfig()) });
});

// POST /api/otp/send
router.post('/send', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const purpose = String(req.body?.purpose || '').trim();

    if (!email || !email.includes('@')) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (!ALLOWED_PURPOSES.includes(purpose)) {
      return res.status(400).json({ message: 'Invalid OTP purpose.' });
    }

    if (purpose === 'register_customer') {
      const exists = await repos.customers.findOne((c) => c.email === email, { email });
      if (exists) {
        return res.status(409).json({ message: 'This email is already registered. Please sign in instead.' });
      }
    } else if (purpose === 'register_driver') {
      const exists = await repos.drivers.findOne(
        (d) => String(d.email || '').toLowerCase() === email,
        { email }
      );
      if (exists) {
        return res.status(409).json({ message: 'A driver with this email is already registered.' });
      }
    } else if (purpose === 'reset_customer') {
      const exists = await repos.customers.findOne((c) => c.email === email, { email });
      if (!exists) return res.status(404).json({ message: 'No customer account found with that email.' });
    } else if (purpose === 'reset_driver') {
      const exists = await repos.drivers.findOne(
        (d) => String(d.email || '').toLowerCase() === email,
        { email }
      );
      if (!exists) return res.status(404).json({ message: 'No driver account found with that email.' });
    } else if (purpose === 'reset_admin') {
      const exists = await repos.users.findOne((u) => u.email === email, { email });
      if (!exists) return res.status(404).json({ message: 'No admin account found with that email.' });
    }

    const result = await sendOtpEmail({ email, purpose });
    return res.json({
      message: `A 6-digit verification code has been sent to ${email}.`,
      ...result,
    });
  } catch (err) {
    return res.status(err.status || 500).json({
      code: err.code || undefined,
      message: err.message || 'Could not send OTP email.',
    });
  }
});

// POST /api/otp/verify (Verify OTP before registration without consuming it yet)
router.post('/verify', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const purpose = String(req.body?.purpose || '').trim();
    const otp = String(req.body?.otp || '').trim();

    if (!email || !email.includes('@')) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (!ALLOWED_PURPOSES.includes(purpose)) {
      return res.status(400).json({ message: 'Invalid OTP purpose.' });
    }
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: 'Please enter a valid 6-digit OTP code.' });
    }

    const check = await verifyOtpOnly({ email, purpose, otp });
    if (!check.valid) {
      return res.status(400).json({ verified: false, message: check.message });
    }
    return res.json({ verified: true, message: 'Email OTP verified successfully!' });
  } catch (err) {
    return res.status(500).json({ verified: false, message: 'Could not verify OTP', error: err.message });
  }
});

// POST /api/otp/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const role = String(req.body?.role || '').trim();
    const otp = String(req.body?.otp || '').trim();
    const newPassword = String(req.body?.newPassword || '');

    if (!['customer', 'driver', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid account role.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const purpose = `reset_${role}`;
    const check = await verifyAndConsumeOtp({ email, purpose, otp });
    if (!check.valid) {
      return res.status(400).json({ message: check.message });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    if (role === 'customer') {
      const cust = await repos.customers.findOne((c) => c.email === email, { email });
      if (!cust) return res.status(404).json({ message: 'Customer account not found.' });
      await repos.customers.updateById(cust._id, { passwordHash });
    } else if (role === 'driver') {
      const drv = await repos.drivers.findOne(
        (d) => String(d.email || '').toLowerCase() === email,
        { email }
      );
      if (!drv) return res.status(404).json({ message: 'Driver account not found.' });
      await repos.drivers.updateById(drv._id, { passwordHash });
    } else if (role === 'admin') {
      const usr = await repos.users.findOne((u) => u.email === email, { email });
      if (!usr) return res.status(404).json({ message: 'Admin account not found.' });
      await repos.users.updateById(usr._id, { passwordHash });
    }

    return res.json({ message: 'Password updated successfully! You can now sign in with your new password.' });
  } catch (err) {
    return res.status(500).json({ message: 'Password reset failed', error: err.message });
  }
});

module.exports = router;
