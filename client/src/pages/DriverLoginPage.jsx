import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Lock, Phone, Truck, Eye, EyeOff } from 'lucide-react';
import K3Logo from '../components/K3Logo';
import ThemeSwitcher from '../components/ThemeSwitcher';
import RippleButton from '../components/RippleButton';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import { api, setDriverToken } from '../api/client';
import { useToast } from '../components/Toast';

export default function DriverLoginPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.driverLogin({ identifier, password });
      setDriverToken(res.token);
      showToast(`Welcome, ${res.driver.name}!`);
      navigate('/driver/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="glass-panel border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-[70px] flex items-center justify-between">
          <Link to="/">
            <K3Logo size="md" showWordmark />
          </Link>
          <div className="flex items-center gap-3">
            <ThemeSwitcher compact />
            <Link
              to="/"
              className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:text-brand"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Home
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-2xl p-8 animate-modal-pop">
          <div className="w-12 h-12 rounded-2xl bg-brand-gradient text-white flex items-center justify-center shadow-brand mb-4">
            <Truck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Driver Portal Sign In</h1>
          <p className="text-sm text-slate-500 mt-1">
            Track your assigned loads, GPS status, and net earnings payout.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone Number or Email</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter registered phone or email"
                  className="w-full h-12 pl-10 pr-4 input-friendly"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-12 pl-10 pr-11 input-friendly"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <RippleButton
              type="submit"
              disabled={submitting}
              className="btn-shine w-full h-12 rounded-2xl bg-brand-gradient shadow-brand text-white text-sm font-extrabold"
            >
              {submitting ? 'Signing In...' : 'Open My Earnings Dashboard'}
              <ArrowRight className="w-4 h-4" />
            </RippleButton>

            <div className="text-right">
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-xs font-bold text-brand hover:underline"
              >
                Forgot password?
              </button>
            </div>
          </form>

          <p className="text-xs text-slate-500 text-center mt-6">
            New driver?{' '}
            <Link to="/driver-register" className="font-extrabold text-brand hover:underline">
              Register with your documents →
            </Link>
          </p>
        </div>
      </main>

      <ForgotPasswordModal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        role="driver"
        titleLabel="Driver"
      />
    </div>
  );
}
