const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { repos } = require('./dataStore');

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

function getEmailProvider() {
  const brevoKey = (process.env.BREVO_API_KEY || '').trim();
  if (brevoKey) {
    const rawFrom = (process.env.SMTP_FROM || process.env.SMTP_USER || '').trim();
    const match = rawFrom.match(/^(.*)<([^>]+)>$/);
    const senderEmail = match ? match[2].trim() : rawFrom;
    const senderName = match ? match[1].trim() || 'K3 Rides' : 'K3 Rides';
    return {
      type: 'brevo',
      apiKey: brevoKey,
      senderName,
      senderEmail,
    };
  }

  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  if (user && pass) {
    return {
      type: 'smtp',
      host: (process.env.SMTP_HOST || 'smtp.gmail.com').trim(),
      port: Number(process.env.SMTP_PORT || 587),
      user,
      pass,
      from: (process.env.SMTP_FROM || `K3 Rides <${user}>`).trim(),
    };
  }

  return null;
}

function getSmtpConfig() {
  return getEmailProvider();
}

function hashOtp(email, purpose, otp) {
  const secret = process.env.JWT_SECRET || 'otp_fallback_key';
  return crypto
    .createHmac('sha256', secret)
    .update(`${String(email).toLowerCase()}|${purpose}|${String(otp).trim()}`)
    .digest('hex');
}

function buildOtpHtml(otp, isReset) {
  return `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;">
      <h2 style="margin:0 0 8px;color:#5b4bff;">K3 Rides Verification</h2>
      <p style="color:#475569;font-size:14px;line-height:1.5;">
        ${isReset ? 'Use this one-time code to reset your password:' : 'Use this one-time code to verify your email and complete registration:'}
      </p>
      <div style="margin:20px 0;padding:16px;background:#f0edff;border-radius:12px;text-align:center;font-size:32px;font-weight:800;letter-spacing:8px;color:#1e1b4b;">
        ${otp}
      </div>
      <p style="color:#64748b;font-size:12px;">
        This code expires in <strong>10 minutes</strong>. Do not share it with anyone.
      </p>
    </div>
  `;
}

async function deliverEmail({ provider, to, subject, html }) {
  if (provider.type === 'brevo') {
    if (!provider.senderEmail) {
      throw new Error('Set SMTP_FROM or SMTP_USER in .env as your verified Brevo sender email.');
    }
    const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': provider.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: provider.senderName, email: provider.senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(data.message || `Brevo email failed (${resp.status})`);
    }
    return;
  }

  // Fallback: Nodemailer SMTP (local dev / VPS)
  const transporter = nodemailer.createTransport({
    host: provider.host,
    port: provider.port,
    secure: provider.port === 465,
    auth: { user: provider.user, pass: provider.pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
  });

  await transporter.sendMail({
    from: provider.from,
    to,
    subject,
    html,
  });
}

async function sendOtpEmail({ email, purpose }) {
  const provider = getEmailProvider();
  if (!provider) {
    const err = new Error(
      'Email OTP is not configured yet. Add BREVO_API_KEY or SMTP_USER/SMTP_PASS to server/.env and restart.'
    );
    err.status = 503;
    err.code = 'SMTP_NOT_CONFIGURED';
    throw err;
  }

  const normalizedEmail = String(email || '').trim().toLowerCase();
  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashOtp(normalizedEmail, purpose, otp);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

  // Invalidate any prior unused OTPs for this email+purpose
  const prior = await repos.otpTokens.findAll(
    (t) => t.email === normalizedEmail && t.purpose === purpose && !t.used
  );
  await Promise.all(prior.map((t) => repos.otpTokens.updateById(t._id, { used: true })));

  await repos.otpTokens.create({
    email: normalizedEmail,
    purpose,
    otpHash,
    expiresAt,
    attempts: 0,
    used: false,
  });

  const isReset = purpose.startsWith('reset_');
  const subject = isReset
    ? 'K3 Rides — Password Reset Verification Code'
    : 'K3 Rides — Email Verification OTP';

  await deliverEmail({
    provider,
    to: normalizedEmail,
    subject,
    html: buildOtpHtml(otp, isReset),
  });

  return { sent: true, expiresInMinutes: 10, provider: provider.type };
}

async function verifyOtpOnly({ email, purpose, otp }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const cleanOtp = String(otp || '').trim();
  if (!normalizedEmail || !cleanOtp) {
    return { valid: false, message: 'Email and 6-digit OTP code are required.' };
  }

  const tokens = await repos.otpTokens.findAll(
    (t) => t.email === normalizedEmail && t.purpose === purpose && !t.used
  );
  const latest = tokens[0];
  if (!latest) {
    return { valid: false, message: 'No active OTP found. Please request a new code.' };
  }
  if (new Date(latest.expiresAt) < new Date()) {
    await repos.otpTokens.updateById(latest._id, { used: true });
    return { valid: false, message: 'OTP has expired. Please request a new code.' };
  }
  if ((latest.attempts || 0) >= MAX_ATTEMPTS) {
    await repos.otpTokens.updateById(latest._id, { used: true });
    return { valid: false, message: 'Too many wrong attempts. Please request a new OTP.' };
  }

  const expected = Buffer.from(latest.otpHash, 'utf8');
  const provided = Buffer.from(hashOtp(normalizedEmail, purpose, cleanOtp), 'utf8');
  const match = expected.length === provided.length && crypto.timingSafeEqual(expected, provided);

  if (!match) {
    await repos.otpTokens.updateById(latest._id, { attempts: (latest.attempts || 0) + 1 });
    return { valid: false, message: 'Incorrect OTP code. Please check your email and try again.' };
  }

  await repos.otpTokens.updateById(latest._id, { verified: true });
  return { valid: true };
}

async function verifyAndConsumeOtp({ email, purpose, otp }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const cleanOtp = String(otp || '').trim();
  if (!normalizedEmail || !cleanOtp) {
    return { valid: false, message: 'Email and 6-digit OTP code are required.' };
  }

  const tokens = await repos.otpTokens.findAll(
    (t) => t.email === normalizedEmail && t.purpose === purpose && !t.used
  );
  const latest = tokens[0];
  if (!latest) {
    return { valid: false, message: 'No active OTP found. Please request a new code.' };
  }
  if (new Date(latest.expiresAt) < new Date()) {
    await repos.otpTokens.updateById(latest._id, { used: true });
    return { valid: false, message: 'OTP has expired. Please request a new code.' };
  }
  if ((latest.attempts || 0) >= MAX_ATTEMPTS) {
    await repos.otpTokens.updateById(latest._id, { used: true });
    return { valid: false, message: 'Too many wrong attempts. Please request a new OTP.' };
  }

  const expected = Buffer.from(latest.otpHash, 'utf8');
  const provided = Buffer.from(hashOtp(normalizedEmail, purpose, cleanOtp), 'utf8');
  const match = expected.length === provided.length && crypto.timingSafeEqual(expected, provided);

  if (!match) {
    await repos.otpTokens.updateById(latest._id, { attempts: (latest.attempts || 0) + 1 });
    return { valid: false, message: 'Incorrect OTP code. Please check your email and try again.' };
  }

  await repos.otpTokens.updateById(latest._id, { used: true, verified: true });
  return { valid: true };
}

module.exports = { getSmtpConfig, getEmailProvider, sendOtpEmail, verifyOtpOnly, verifyAndConsumeOtp };
