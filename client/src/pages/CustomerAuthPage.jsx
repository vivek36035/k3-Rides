import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  Lock,
  User,
  Phone,
  Building2,
  MapPin,
  Eye,
  EyeOff,
  Sparkles,
  ShieldCheck,
  Truck,
  KeyRound,
} from 'lucide-react';
import K3Logo from '../components/K3Logo';
import ThemeSwitcher from '../components/ThemeSwitcher';
import RippleButton from '../components/RippleButton';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import { api, getCustomerToken, setCustomerToken } from '../api/client';
import { useToast } from '../components/Toast';

export default function CustomerAuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  // Registration sits on the LEFT, Login smoothly shifts to the RIGHT
  const [isLogin, setIsLogin] = useState(location.pathname === '/customer/login');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    name: '',
    company: '',
    phone: '',
    email: '',
    password: '',
    otp: '',
    city: 'Mumbai',
    gstNumber: '',
  });

  useEffect(() => {
    setIsLogin(location.pathname === '/customer/login');
    setError('');
  }, [location.pathname]);

  useEffect(() => {
    if (getCustomerToken()) {
      navigate('/customer/dashboard', { replace: true });
    }
  }, []);

  function switchMode(toLogin) {
    setError('');
    setIsLogin(toLogin);
    navigate(toLogin ? '/customer/login' : '/customer/register', { replace: true });
  }

  function triggerShake(msg) {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 420);
  }

  async function handleSendRegOtp() {
    if (!regForm.email || !regForm.email.includes('@')) {
      triggerShake('Please enter a valid email address first.');
      return;
    }
    setError('');
    setSendingOtp(true);
    try {
      const res = await api.sendOtp(regForm.email, 'register_customer');
      setOtpSent(true);
      setOtpVerified(false);
      showToast(res.message || '6-digit OTP sent to your email!');
    } catch (err) {
      triggerShake(err.message || 'Could not send OTP');
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyRegOtp() {
    if (!regForm.email || !regForm.email.includes('@')) {
      triggerShake('Please enter a valid email address first.');
      return;
    }
    if (!/^\d{6}$/.test(String(regForm.otp || '').trim())) {
      triggerShake('Please enter the 6-digit OTP code first.');
      return;
    }
    setError('');
    setVerifyingOtp(true);
    try {
      const res = await api.verifyOtp(regForm.email, 'register_customer', regForm.otp);
      setOtpVerified(true);
      showToast(res.message || 'Email OTP verified!');
    } catch (err) {
      setOtpVerified(false);
      triggerShake(err.message || 'Invalid OTP');
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    if (!otpVerified) {
      triggerShake('Please click "Verify OTP" to verify your email before registering.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await api.customerRegister(regForm);
      setCustomerToken(res.token);
      showToast(`Welcome to K3 Rides, ${res.customer.name}!`);
      navigate('/customer/dashboard', { replace: true });
    } catch (err) {
      triggerShake(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.customerLogin(loginForm);
      setCustomerToken(res.token);
      showToast(`Welcome back, ${res.customer.name}!`);
      navigate('/customer/dashboard', { replace: true });
    } catch (err) {
      triggerShake(err.message || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  }

  const registerFormContent = (
    <form onSubmit={handleRegister} className="space-y-3.5">
      <div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-soft text-brand text-[11px] font-extrabold">
          <Sparkles className="w-3 h-3" /> New Customer Account
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
          Create Account
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Book trucks faster, track every shipment &amp; view all GST bills.
        </p>
      </div>

      {!isLogin && error && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {error}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="relative">
          <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            required
            placeholder="Full Name *"
            value={regForm.name}
            onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
            className="w-full h-11 pl-10 pr-3 input-friendly text-xs sm:text-sm"
          />
        </div>
        <div className="relative">
          <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            placeholder="Company / Shop Name"
            value={regForm.company}
            onChange={(e) => setRegForm({ ...regForm, company: e.target.value })}
            className="w-full h-11 pl-10 pr-3 input-friendly text-xs sm:text-sm"
          />
        </div>
        <div className="relative">
          <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            required
            placeholder="Phone (+91 ...) *"
            value={regForm.phone}
            onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
            className="w-full h-11 pl-10 pr-3 input-friendly text-xs sm:text-sm"
          />
        </div>
        <div className="relative">
          <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            placeholder="City"
            value={regForm.city}
            onChange={(e) => setRegForm({ ...regForm, city: e.target.value })}
            className="w-full h-11 pl-10 pr-3 input-friendly text-xs sm:text-sm"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            required
            type="email"
            placeholder="Email Address *"
            value={regForm.email}
            onChange={(e) => {
              setRegForm({ ...regForm, email: e.target.value });
              setOtpSent(false);
              setOtpVerified(false);
            }}
            className="w-full h-11 pl-10 pr-3 input-friendly text-xs sm:text-sm"
          />
        </div>
        <button
          type="button"
          onClick={handleSendRegOtp}
          disabled={sendingOtp}
          className="btn-press px-3.5 h-11 rounded-2xl bg-brand-soft text-brand border border-brand-soft text-xs font-extrabold hover-brand-gradient shrink-0"
        >
          {sendingOtp ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send OTP'}
        </button>
      </div>

      <div className="space-y-1.5">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              required
              maxLength={6}
              disabled={otpVerified}
              placeholder="6-Digit Email OTP *"
              value={regForm.otp}
              onChange={(e) => {
                setRegForm({ ...regForm, otp: e.target.value.replace(/\D/g, '') });
                setOtpVerified(false);
              }}
              className="w-full h-11 pl-10 pr-3 input-friendly font-mono font-bold tracking-widest text-xs sm:text-sm disabled:bg-emerald-50/70 disabled:text-emerald-800 disabled:border-emerald-300"
            />
          </div>
          {otpVerified ? (
            <span className="inline-flex items-center gap-1 px-3.5 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold shrink-0">
              <CheckCircle2 className="w-4 h-4" /> Verified
            </span>
          ) : (
            <button
              type="button"
              onClick={handleVerifyRegOtp}
              disabled={verifyingOtp || regForm.otp.length !== 6}
              className="btn-press px-3.5 h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shrink-0 disabled:opacity-50"
            >
              {verifyingOtp ? 'Checking...' : 'Verify OTP'}
            </button>
          )}
        </div>
        {otpVerified && (
          <p className="text-[11px] font-bold text-emerald-700 pl-1">
            Email verified successfully — you can now create your account.
          </p>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="relative">
          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            required
            minLength={6}
            type={showPass ? 'text' : 'password'}
            placeholder="Password (min 6 chars) *"
            value={regForm.password}
            onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
            className="w-full h-11 pl-10 pr-9 input-friendly text-xs sm:text-sm"
          />
          <button
            type="button"
            onClick={() => setShowPass((v) => !v)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
          >
            {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        </div>
        <input
          placeholder="GST Number (optional)"
          value={regForm.gstNumber}
          onChange={(e) => setRegForm({ ...regForm, gstNumber: e.target.value })}
          className="w-full h-11 px-3.5 input-friendly text-xs sm:text-sm"
        />
      </div>

      <RippleButton
        type="submit"
        disabled={submitting}
        className="btn-shine w-full h-12 rounded-2xl bg-brand-gradient shadow-brand text-white text-sm font-extrabold"
      >
        {submitting ? 'Creating Account...' : 'Register & Start Booking'}
        <ArrowRight className="w-4 h-4" />
      </RippleButton>

      <p className="text-center text-xs text-slate-500 pt-1">
        Already registered?{' '}
        <button
          type="button"
          onClick={() => switchMode(true)}
          className="font-extrabold text-brand hover:underline"
        >
          Sign In →
        </button>
      </p>
    </form>
  );

  const loginFormContent = (
    <form onSubmit={handleLogin} className="space-y-4">
      <div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold">
          <ShieldCheck className="w-3 h-3" /> Welcome Back
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
          Customer Sign In
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          View all your active trips, bills &amp; payment receipts.
        </p>
      </div>

      {isLogin && error && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
        <div className="relative">
          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            required
            type="email"
            autoComplete="username"
            placeholder="Enter your email"
            value={loginForm.email}
            onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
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
            autoComplete="current-password"
            placeholder="Enter your password"
            value={loginForm.password}
            onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
            className="w-full h-12 pl-10 pr-11 input-friendly"
          />
          <button
            type="button"
            onClick={() => setShowPass((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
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
        {submitting ? 'Signing In...' : 'Sign In to My Bookings'}
        <ArrowRight className="w-4 h-4" />
      </RippleButton>

      <div className="flex items-center justify-between text-xs pt-1">
        <button
          type="button"
          onClick={() => setForgotOpen(true)}
          className="font-bold text-brand hover:underline"
        >
          Forgot password?
        </button>
        <p className="text-slate-500">
          New?{' '}
          <button
            type="button"
            onClick={() => switchMode(false)}
            className="font-extrabold text-brand hover:underline"
          >
            Create Account →
          </button>
        </p>
      </div>
    </form>
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="glass-panel border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-[70px] flex items-center justify-between gap-4">
          <Link to="/" className="hover:scale-[1.03] transition-transform">
            <K3Logo size="md" showWordmark />
          </Link>
          <div className="flex items-center gap-3">
            <ThemeSwitcher compact />
            <Link
              to="/"
              className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:text-brand"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back Home
            </Link>
          </div>
        </div>
      </header>

      {/* Center Stage */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        {/* DESKTOP: True Slow Double-Sliding Split Auth Card */}
        <div
          className={`hidden md:block relative w-full max-w-[1000px] min-h-[600px] bg-white rounded-[32px] border border-slate-200/80 shadow-2xl overflow-hidden ${
            shake ? 'animate-shake' : ''
          }`}
        >
          {/* LEFT PANEL: Registration Form */}
          <div
            className={`absolute top-0 left-0 w-1/2 h-full px-10 py-10 flex items-center transition-all duration-[750ms] ease-[cubic-bezier(0.65,0,0.35,1)] ${
              !isLogin
                ? 'opacity-100 translate-x-0 z-20 pointer-events-auto'
                : 'opacity-0 -translate-x-10 z-10 pointer-events-none'
            }`}
          >
            <div className="w-full">{registerFormContent}</div>
          </div>

          {/* RIGHT PANEL: Login Form */}
          <div
            className={`absolute top-0 right-0 w-1/2 h-full px-12 py-10 flex items-center transition-all duration-[750ms] ease-[cubic-bezier(0.65,0,0.35,1)] ${
              isLogin
                ? 'opacity-100 translate-x-0 z-20 pointer-events-auto'
                : 'opacity-0 translate-x-10 z-10 pointer-events-none'
            }`}
          >
            <div className="w-full">{loginFormContent}</div>
          </div>

          {/* SLIDING GRADIENT CURTAIN (starts RIGHT for Registration, SLOWLY shifts LEFT for Login!) */}
          <div
            className={`absolute top-0 left-0 w-1/2 h-full z-30 bg-hero-banner text-white overflow-hidden transition-transform duration-[750ms] ease-[cubic-bezier(0.65,0,0.35,1)] ${
              isLogin ? 'translate-x-0' : 'translate-x-full'
            }`}
          >
            {/* Ambient orbs inside sliding curtain */}
            <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/15 blur-2xl animate-blob pointer-events-none" />
            <div className="absolute -bottom-20 -left-16 w-72 h-72 rounded-full bg-amber-300/20 blur-3xl animate-blob pointer-events-none" style={{ animationDelay: '3s' }} />

            <div className="relative z-10 h-full px-10 py-12 flex flex-col justify-between text-center">
              <div className="inline-flex items-center justify-center gap-2 self-center px-3.5 py-1.5 rounded-full bg-white/15 border border-white/25 backdrop-blur-sm text-xs font-extrabold">
                <Truck className="w-3.5 h-3.5" />
                K3 Rides Shipper Portal
              </div>

              {/* Sliding Inner Copy */}
              <div className="relative min-h-[210px] flex items-center justify-center">
                {/* Copy shown during REGISTRATION (curtain on RIGHT) */}
                <div
                  className={`absolute inset-0 flex flex-col items-center justify-center space-y-4 transition-all duration-[650ms] ease-[cubic-bezier(0.65,0,0.35,1)] ${
                    !isLogin
                      ? 'opacity-100 translate-y-0 pointer-events-auto'
                      : 'opacity-0 translate-y-6 pointer-events-none'
                  }`}
                >
                  <h3 className="text-3xl font-extrabold leading-tight">
                    Already Have an Account?
                  </h3>
                  <p className="text-sm text-white/85 max-w-xs leading-relaxed">
                    Sign in to check all your active shipments, download GST invoices, and book repeat loads in one click.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode(true)}
                    className="btn-press btn-shine mt-2 inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-white text-slate-900 font-extrabold text-sm shadow-xl"
                  >
                    Sign In
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Copy shown during LOGIN (curtain on LEFT) */}
                <div
                  className={`absolute inset-0 flex flex-col items-center justify-center space-y-4 transition-all duration-[650ms] ease-[cubic-bezier(0.65,0,0.35,1)] ${
                    isLogin
                      ? 'opacity-100 translate-y-0 pointer-events-auto'
                      : 'opacity-0 -translate-y-6 pointer-events-none'
                  }`}
                >
                  <h3 className="text-3xl font-extrabold leading-tight">
                    Hello, Shipper!
                  </h3>
                  <p className="text-sm text-white/85 max-w-xs leading-relaxed">
                    Create your free K3 Rides account to manage bookings, live GPS tracking &amp; digital bills effortlessly.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode(false)}
                    className="btn-press btn-shine mt-2 inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-white text-slate-900 font-extrabold text-sm shadow-xl"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Create Account
                  </button>
                </div>
              </div>

              <p className="text-[11.5px] font-semibold text-white/80">
                100% Verified Drivers • Transparent GST Billing • Live GPS
              </p>
            </div>
          </div>
        </div>

        {/* MOBILE: Smooth Tabbed Switch Card */}
        <div
          className={`md:hidden w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 space-y-5 ${
            shake ? 'animate-shake' : ''
          }`}
        >
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100">
            <button
              type="button"
              onClick={() => switchMode(false)}
              className={`py-2.5 rounded-xl text-xs font-extrabold transition-all duration-300 ${
                !isLogin ? 'bg-brand-gradient text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => switchMode(true)}
              className={`py-2.5 rounded-xl text-xs font-extrabold transition-all duration-300 ${
                isLogin ? 'bg-brand-gradient text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
          </div>
          <div key={isLogin ? 'login' : 'reg'} className="animate-page-enter">
            {isLogin ? loginFormContent : registerFormContent}
          </div>
        </div>
      </main>

      <ForgotPasswordModal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        role="customer"
        titleLabel="Customer"
      />
    </div>
  );
}
