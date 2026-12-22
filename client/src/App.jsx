import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './components/AdminLayout';
import HomePage from './pages/HomePage';
import DriverAuthPage from './pages/DriverAuthPage';
import DriverDashboardPage from './pages/DriverDashboardPage';
import CustomerAuthPage from './pages/CustomerAuthPage';
import CustomerDashboardPage from './pages/CustomerDashboardPage';
import TrackTripPage from './pages/TrackTripPage';
import AdminLoginPage from './pages/AdminLoginPage';
import DashboardPage from './pages/admin/DashboardPage';
import DriverKYCPage from './pages/admin/DriverKYCPage';
import VehiclesPage from './pages/admin/VehiclesPage';
import BannersPage from './pages/admin/BannersPage';
import CustomersPage from './pages/admin/CustomersPage';
import TripsPage from './pages/admin/TripsPage';
import SubscriptionsPage from './pages/admin/SubscriptionsPage';
import CommissionPage from './pages/admin/CommissionPage';
import WalletPage from './pages/admin/WalletPage';
import SettingsPage from './pages/admin/SettingsPage';

export default function App() {
  return (
    <Routes>
      {/* Public K3 Rides Website */}
      <Route path="/" element={<HomePage />} />
      <Route path="/driver-register" element={<DriverAuthPage />} />
      <Route path="/driver/login" element={<DriverAuthPage />} />
      <Route path="/driver/dashboard" element={<DriverDashboardPage />} />
      <Route path="/customer/login" element={<CustomerAuthPage />} />
      <Route path="/customer/register" element={<CustomerAuthPage />} />
      <Route path="/customer/dashboard" element={<CustomerDashboardPage />} />
      <Route path="/track" element={<TrackTripPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />

      {/* Protected Admin Panel */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="driver-kyc" element={<DriverKYCPage />} />
        <Route path="vehicles" element={<VehiclesPage />} />
        <Route path="banners" element={<BannersPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="trips" element={<TripsPage />} />
        <Route path="subscriptions" element={<SubscriptionsPage />} />
        <Route path="commission" element={<CommissionPage />} />
        <Route path="wallet" element={<WalletPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
