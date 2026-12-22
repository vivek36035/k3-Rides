const jwt = require('jsonwebtoken');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('Missing JWT_SECRET environment variable. Set it in server/.env.');
  }
  return secret;
}

function generateToken(user) {
  return jwt.sign(
    { id: user._id, email: user.email, name: user.name, role: user.role },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function generateDriverToken(driver) {
  return jwt.sign(
    { id: driver._id, phone: driver.phone, name: driver.name, role: 'driver' },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function generateCustomerToken(customer) {
  return jwt.sign(
    { id: customer._id, email: customer.email, name: customer.name, role: 'customer' },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function protect(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized: missing token' });
  }
  try {
    const token = header.slice(7);
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.role === 'driver' || decoded.role === 'customer') {
      return res.status(403).json({ message: 'Forbidden: admin access required' });
    }
    req.user = decoded;
    return next();
  } catch {
    return res.status(401).json({ message: 'Unauthorized: invalid or expired token' });
  }
}

function protectCustomer(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized: missing customer token' });
  }
  try {
    const token = header.slice(7);
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.role !== 'customer') {
      return res.status(403).json({ message: 'Forbidden: customer account required' });
    }
    req.customer = decoded;
    return next();
  } catch {
    return res.status(401).json({ message: 'Unauthorized: invalid or expired session' });
  }
}

function protectDriver(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized: missing driver token' });
  }
  try {
    const token = header.slice(7);
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.role !== 'driver') {
      return res.status(403).json({ message: 'Forbidden: driver account required' });
    }
    req.driver = decoded;
    return next();
  } catch {
    return res.status(401).json({ message: 'Unauthorized: invalid or expired session' });
  }
}

module.exports = {
  generateToken,
  generateDriverToken,
  generateCustomerToken,
  protect,
  protectDriver,
  protectCustomer,
};
