const TOKEN_KEY = 'k3_rides_admin_token';
const DRIVER_TOKEN_KEY = 'k3_rides_driver_token';
const CUSTOMER_TOKEN_KEY = 'k3_rides_customer_token';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function getDriverToken() {
  return localStorage.getItem(DRIVER_TOKEN_KEY);
}

export function setDriverToken(token) {
  if (token) localStorage.setItem(DRIVER_TOKEN_KEY, token);
  else localStorage.removeItem(DRIVER_TOKEN_KEY);
}

export function getCustomerToken() {
  return localStorage.getItem(CUSTOMER_TOKEN_KEY);
}

export function setCustomerToken(token) {
  if (token) localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
  else localStorage.removeItem(CUSTOMER_TOKEN_KEY);
}

async function request(path, options = {}, authMode = 'admin') {
  const token =
    authMode === 'driver' || authMode === true
      ? getDriverToken()
      : authMode === 'customer'
      ? getCustomerToken()
      : getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // Auth
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/api/auth/me'),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  // Public
  publicSummary: () => request('/api/admin/public/summary'),
  createPublicTrip: (payload) => request('/api/trips/public', { method: 'POST', body: JSON.stringify(payload) }),
  trackTrip: (code) => request(`/api/trips/track/${encodeURIComponent(code)}`),
  payTripPublic: (code, method) =>
    request(`/api/trips/track/${encodeURIComponent(code)}/pay`, {
      method: 'POST',
      body: JSON.stringify({ method }),
    }),
  getPaymentConfig: () => request('/api/payments/config'),
  createRazorpayOrder: (bookingCode) =>
    request('/api/payments/razorpay/order', { method: 'POST', body: JSON.stringify({ bookingCode }) }),
  verifyRazorpayPayment: (payload) =>
    request('/api/payments/razorpay/verify', { method: 'POST', body: JSON.stringify(payload) }),
  createDriverRazorpayOrder: (tripId) =>
    request('/api/payments/razorpay/driver-order', { method: 'POST', body: JSON.stringify({ tripId }) }),
  verifyDriverRazorpayPayment: (payload) =>
    request('/api/payments/razorpay/driver-verify', { method: 'POST', body: JSON.stringify(payload) }),
  registerDriverPublic: (payload) => request('/api/drivers/register', { method: 'POST', body: JSON.stringify(payload) }),

  // Email OTP & Password Reset
  getOtpStatus: () => request('/api/otp/status'),
  sendOtp: (email, purpose) =>
    request('/api/otp/send', { method: 'POST', body: JSON.stringify({ email, purpose }) }),
  verifyOtp: (email, purpose, otp) =>
    request('/api/otp/verify', { method: 'POST', body: JSON.stringify({ email, purpose, otp }) }),
  resetPasswordWithOtp: (payload) =>
    request('/api/otp/reset-password', { method: 'POST', body: JSON.stringify(payload) }),

  // Driver Portal
  driverLogin: (payload) => request('/api/drivers/login', { method: 'POST', body: JSON.stringify(payload) }),
  driverDashboard: () => request('/api/drivers/me/dashboard', {}, 'driver'),
  driverUpdateGps: (payload) =>
    request('/api/drivers/me/gps', { method: 'PATCH', body: JSON.stringify(payload) }, 'driver'),
  driverAcceptTrip: (tripId) =>
    request(`/api/drivers/me/trips/${tripId}/accept`, { method: 'POST' }, 'driver'),
  driverUpdateTripStatus: (tripId, status, otp = '') =>
    request(`/api/drivers/me/trips/${tripId}/status`, { method: 'PATCH', body: JSON.stringify({ status, otp }) }, 'driver'),

  // Customer Portal
  customerRegister: (payload) =>
    request('/api/customers/register', { method: 'POST', body: JSON.stringify(payload) }),
  customerLogin: (payload) =>
    request('/api/customers/login', { method: 'POST', body: JSON.stringify(payload) }),
  customerDashboard: () => request('/api/customers/me/dashboard', {}, 'customer'),
  customerCreateTrip: (payload) =>
    request('/api/customers/me/trips', { method: 'POST', body: JSON.stringify(payload) }, 'customer'),

  // Admin overview & search
  dashboard: () => request('/api/admin/dashboard'),
  search: (q) => request(`/api/admin/search?q=${encodeURIComponent(q)}`),

  // Drivers
  getDrivers: (status = 'all') => request(`/api/drivers?status=${encodeURIComponent(status)}`),
  createDriver: (payload) => request('/api/drivers', { method: 'POST', body: JSON.stringify(payload) }),
  updateDriverKyc: (id, payload) => request(`/api/drivers/${id}/kyc`, { method: 'PATCH', body: JSON.stringify(payload) }),
  setDriverPassword: (id, password) =>
    request(`/api/drivers/${id}/set-password`, { method: 'PATCH', body: JSON.stringify({ password }) }),
  updateDriver: (id, payload) => request(`/api/drivers/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteDriver: (id) => request(`/api/drivers/${id}`, { method: 'DELETE' }),

  // Customers
  getCustomers: () => request('/api/customers'),
  createCustomer: (payload) => request('/api/customers', { method: 'POST', body: JSON.stringify(payload) }),
  updateCustomerStatus: (id, status) =>
    request(`/api/customers/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteCustomer: (id) => request(`/api/customers/${id}`, { method: 'DELETE' }),

  // Vehicles
  getVehicles: () => request('/api/vehicles'),
  createVehicle: (payload) => request('/api/vehicles', { method: 'POST', body: JSON.stringify(payload) }),
  updateVehicle: (id, payload) => request(`/api/vehicles/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteVehicle: (id) => request(`/api/vehicles/${id}`, { method: 'DELETE' }),

  // Trips
  getTrips: (status = 'all') => request(`/api/trips?status=${encodeURIComponent(status)}`),
  createTrip: (payload) => request('/api/trips', { method: 'POST', body: JSON.stringify(payload) }),
  updateTripStatus: (id, payload) =>
    request(`/api/trips/${id}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
  markCustomerPaid: (id, method = 'Cash on Delivery') =>
    request(`/api/trips/${id}/mark-customer-paid`, { method: 'POST', body: JSON.stringify({ method }) }),
  payDriver: (id, method = 'Cash on Delivery') =>
    request(`/api/trips/${id}/pay-driver`, { method: 'POST', body: JSON.stringify({ method }) }),
  deleteTrip: (id) => request(`/api/trips/${id}`, { method: 'DELETE' }),

  // Banners
  getBanners: () => request('/api/banners'),
  createBanner: (payload) => request('/api/banners', { method: 'POST', body: JSON.stringify(payload) }),
  updateBanner: (id, payload) => request(`/api/banners/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteBanner: (id) => request(`/api/banners/${id}`, { method: 'DELETE' }),

  // Subscriptions
  getSubscriptions: () => request('/api/subscriptions'),
  createSubscription: (payload) => request('/api/subscriptions', { method: 'POST', body: JSON.stringify(payload) }),
  updateSubscription: (id, payload) =>
    request(`/api/subscriptions/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteSubscription: (id) => request(`/api/subscriptions/${id}`, { method: 'DELETE' }),

  // Commission & Wallet & Settings
  getCommission: () => request('/api/admin/commission'),
  updateCommission: (payload) => request('/api/admin/commission', { method: 'PUT', body: JSON.stringify(payload) }),
  getWallet: () => request('/api/admin/wallet'),
  addWalletTransaction: (payload) =>
    request('/api/admin/wallet/transactions', { method: 'POST', body: JSON.stringify(payload) }),
  getSettings: () => request('/api/admin/settings'),
  updateSettings: (payload) => request('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }),
};
