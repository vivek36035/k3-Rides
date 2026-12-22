const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { connectDB, getDBStatus } = require('./config/db');
const { seedMongoIfEmpty } = require('./utils/dataStore');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const driverRoutes = require('./routes/drivers');
const customerRoutes = require('./routes/customers');
const vehicleRoutes = require('./routes/vehicles');
const tripRoutes = require('./routes/trips');
const bannerRoutes = require('./routes/banners');
const subscriptionRoutes = require('./routes/subscriptions');
const paymentRoutes = require('./routes/payments');
const otpRoutes = require('./routes/otp');

const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  `http://localhost:${PORT}`,
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin/non-browser requests (curl, server-served client) and configured origins
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'K3 Rides API',
    timestamp: new Date().toISOString(),
    db: getDBStatus(),
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/otp', otpRoutes);

// Serve built React client in production
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ message: 'API route not found' });
    }
    return res.sendFile(path.join(clientDist, 'index.html'));
  });
}

async function start() {
  if (!process.env.JWT_SECRET) {
    console.error('[Security] Missing JWT_SECRET in server/.env. Refusing to start.');
    process.exit(1);
  }
  await connectDB();
  await seedMongoIfEmpty();
  app.listen(PORT, () => {
    console.log(`[Server] K3 Rides backend running on http://localhost:${PORT}`);
  });
}

start();
