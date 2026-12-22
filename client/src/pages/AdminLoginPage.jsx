import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, ShieldCheck, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import K3Logo from '../components/K3Logo';
import ThemeSwitcher from '../components/ThemeSwitcher';
import RippleButton from '../components/RippleButton';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

export default function AdminLoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/admin/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      showToast('Welcome back to K3 Rides Admin Panel');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid credentials');
      setShake(true);
      setTimeout(() => setShake(false), 450);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-[#2a1454] text-white p-12 flex-col justify-between">
        <img
          src="/images/hero-fleet.jpg"
          alt="K3 Fleet"
          className="absolute inset-0 w-full h-full object-cover opacity-35 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1a0b38]/95 via-[#3b1578]/75 to-[#831843]/55" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-blue-500/25 blur-3xl animate-blob pointer-events-none" />
        <div className="absolute top-20 right-10 w-64 h-64 rounded-full bg-emerald-400/15 blur-3xl animate-blob pointer-events-none" style={{ animationDelay: '4s' }} />

        <div className="relative z-10 flex items-center justify-between animate-fade-in-up">
          <K3Logo size="md" />
          <Link
            to="/"
            className="btn-press inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white backdrop-blur-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Website
          </Link>
        </div>

        <div className="relative z-10 space-y-4 max-w-md animate-fade-in-up stagger-1">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-bold backdrop-blur-sm">
            <ShieldCheck className="w-3.5 h-3.5" />
            Encrypted Operations Console
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
            K3 Rides Network Command Center
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Inspect driver KYC documents, monitor live highway shipments, manage subscriptions, and reconcile K3 ledger balances from one secure dashboard.
          </p>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          K3 Transport Co. • Fleet &amp; Dispatch Operations
        </p>
      </div>

      {/* Right Login Card */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
        <div
          className={`w-full max-w-md bg-white rounded-3xl border border-slate-200/90 shadow-2xl shadow-slate-900/5 p-8 sm:p-9 animate-modal-pop ${
            shake ? 'animate-shake' : ''
          }`}
        >
          <div className="flex items-center justify-between mb-5">
            <div className="lg:hidden">
              <K3Logo size="md" />
            </div>
            <div className="flex items-center gap-2.5 ml-auto">
              <ThemeSwitcher compact />
              <Link to="/" className="lg:hidden text-xs font-bold text-brand hover:underline">
                ← Website
              </Link>
            </div>
          </div>

          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Admin Sign In</h2>
          <p className="text-sm text-slate-500 mt-1">
            Enter your credentials to access K3 Rides Operations.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold animate-fade-in-up">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Admin Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="Enter admin email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-12 pl-10 pr-4 input-friendly"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-12 pl-10 pr-11 input-friendly"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 active:scale-90 transition-all"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <RippleButton
              type="submit"
              disabled={submitting}
              className="btn-shine w-full h-12 mt-2 rounded-xl bg-brand-gradient shadow-brand disabled:opacity-60 text-white font-extrabold text-sm shadow-lg shadow-brand"
            >
              {submitting ? 'Authenticating...' : 'Sign In to Dashboard'}
              <ArrowRight className="w-4 h-4" />
            </RippleButton>

            <div className="text-right pt-1">
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-xs font-bold text-brand hover:underline"
              >
                Forgot password?
              </button>
            </div>
          </form>
        </div>
      </div>

      <ForgotPasswordModal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        role="admin"
        titleLabel="Admin"
      />
    </div>
  );
}
