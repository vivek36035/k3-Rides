import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  Lock,
  User,
  Phone,
  MapPin,
  Eye,
  EyeOff,
  Truck,
  KeyRound,
  Upload,
  FileText,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import K3Logo from '../components/K3Logo';
import ThemeSwitcher from '../components/ThemeSwitcher';
import RippleButton from '../components/RippleButton';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import { api, getDriverToken, setDriverToken } from '../api/client';
import { useToast } from '../components/Toast';

export default function DriverAuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  // Registration on LEFT, Login slowly shifts curtain to LEFT so Login sits on RIGHT
  const [isLogin, setIsLogin] = useState(location.pathname === '/driver/login');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [submittedDriver, setSubmittedDriver] = useState(null);

  const [loginForm, setLoginForm] = useState({ identifier: '', password: '' });
  const [regForm, setRegForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    otp: '',
    city: 'Mumbai',
    aadhaarNumber: '',
    licenseNumber: '',
    rcNumber: '',
    vehicleType: '20FT Container',
    vehiclePlate: '',
  });
  const [documents, setDocuments] = useState({
    aadhaarFileName: '',
    licenseFileName: '',
    rcFileName: '',
    aadhaarPreview: '',
    licensePreview: '',
    rcPreview: '',
  });

  useEffect(() => {
    setIsLogin(location.pathname === '/driver/login');
    setError('');
  }, [location.pathname]);

  useEffect(() => {
    if (getDriverToken()) {
      navigate('/driver/dashboard', { replace: true });
    }
  }, []);

  function switchMode(toLogin) {
    setError('');
    setSubmittedDriver(null);
    setIsLogin(toLogin);
    navigate(toLogin ? '/driver/login' : '/driver-register', { replace: true });
  }

  function triggerShake(msg) {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 420);
  }

  function handleFileChange(fieldKey, e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      showToast('Please select a file smaller than 1.5 MB', 'error');
      return;
    }
    const nameKey = `${fieldKey}FileName`;
    const previewKey = `${fieldKey}Preview`;
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        setDocuments((prev) => ({
          ...prev,
          [nameKey]: file.name,
          [previewKey]: String(reader.result || ''),
        }));
      };
      reader.readAsDataURL(file);
    } else {
      setDocuments((prev) => ({ ...prev, [nameKey]: file.name, [previewKey]: '' }));
    }
    showToast(`Attached ${file.name}`, 'info');
  }

  async function handleSendOtp() {
    if (!regForm.email || !regForm.email.includes('@')) {
      triggerShake('Please enter a valid email address first.');
      return;
    }
    setError('');
    setSendingOtp(true);
    try {
      const res = await api.sendOtp(regForm.email, 'register_driver');
      setOtpSent(true);
      showToast(res.message || '6-digit OTP sent to your email!');
    } catch (err) {
      triggerShake(err.message || 'Could not send OTP');
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.registerDriverPublic({ ...regForm, documents });
      setSubmittedDriver(res.driver);
      showToast('Driver registration submitted! Pending Admin KYC verification.');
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
      const res = await api.driverLogin(loginForm);
      setDriverToken(res.token);
      showToast(`Welcome, ${res.driver.name}!`);
      navigate('/driver/dashboard', { replace: true });
    } catch (err) {
      triggerShake(err.message || 'Invalid credentials');
    } finally {
      setSubmitting(false);
    }
  }

  const registerFormContent = submittedDriver ? (
    <div className="text-center space-y-4 py-6 animate-bounce-in">
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center mx-auto shadow-lg">
        <CheckCircle2 className="w-7 h-7" />
      </div>
      <h3 className="text-2xl font-extrabold text-slate-900">Registration Submitted!</h3>
      <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
        Thank you, <strong>{submittedDriver.name}</strong>. Your vehicle{' '}
        <strong>{submittedDriver.vehiclePlate}</strong> and documents are now in the{' '}
        <strong className="text-amber-600">Pending KYC</strong> queue.
      </p>
      <div className="flex flex-wrap justify-center gap-2.5 pt-2">
        <button
          type="button"
          onClick={() => switchMode(true)}
          className="btn-press btn-shine px-5 py-2.5 rounded-2xl bg-brand-gradient text-white text-xs font-extrabold shadow-brand"
        >
          Sign In to Driver Portal →
        </button>
        <Link
          to="/"
          className="btn-press px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold"
        >
          Home
        </Link>
      </div>
    </div>
  ) : (
    <form onSubmit={handleRegister} className="space-y-3">
      <div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-soft text-brand text-[11px] font-extrabold">
          <ShieldCheck className="w-3 h-3" /> Partner Driver Onboarding
        </span>
        <h2 className="text-2xl font-extrabold text-slate-900 mt-1.5 tracking-tight">
          Register as Driver
        </h2>
      </div>

      {!isLogin && error && (
        <div className="p-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {error}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-2.5">
        <div className="relative">
          <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            required
            placeholder="Full Name *"
            value={regForm.name}
            onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
            className="w-full h-10 pl-9 pr-3 input-friendly text-xs"
          />
        </div>
        <div className="relative">
          <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            required
            placeholder="Phone (+91 ...) *"
            value={regForm.phone}
            onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
            className="w-full h-10 pl-9 pr-3 input-friendly text-xs"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            required
            type="email"
            placeholder="Email Address *"
            value={regForm.email}
            onChange={(e) => {
              setRegForm({ ...regForm, email: e.target.value });
              setOtpSent(false);
            }}
            className="w-full h-10 pl-9 pr-3 input-friendly text-xs"
          />
        </div>
        <button
          type="button"
          onClick={handleSendOtp}
          disabled={sendingOtp}
          className="btn-press px-3 h-10 rounded-xl bg-brand-soft text-brand border border-brand-soft text-[11px] font-extrabold hover-brand-gradient shrink-0"
        >
          {sendingOtp ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send OTP'}
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-2.5">
        <div className="relative">
          <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            maxLength={6}
            placeholder="6-Digit OTP (optional)"
            value={regForm.otp}
            onChange={(e) => setRegForm({ ...regForm, otp: e.target.value.replace(/\D/g, '') })}
            className="w-full h-10 pl-9 pr-3 input-friendly font-mono font-bold tracking-widest text-xs"
          />
        </div>
        <div className="relative">
          <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            required
            minLength={6}
            type={showPass ? 'text' : 'password'}
            placeholder="Password (min 6) *"
            value={regForm.password}
            onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
            className="w-full h-10 pl-9 pr-8 input-friendly text-xs"
          />
          <button
            type="button"
            onClick={() => setShowPass((v) => !v)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
          >
            {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-2.5">
        <input
          required
          placeholder="Aadhaar (XXXX-XXXX-1234) *"
          value={regForm.aadhaarNumber}
          onChange={(e) => setRegForm({ ...regForm, aadhaarNumber: e.target.value })}
          className="h-10 px-3 input-friendly text-xs"
        />
        <input
          required
          placeholder="Driving License No. *"
          value={regForm.licenseNumber}
          onChange={(e) => setRegForm({ ...regForm, licenseNumber: e.target.value })}
          className="h-10 px-3 input-friendly text-xs"
        />
        <input
          required
          placeholder="RC Number *"
          value={regForm.rcNumber}
          onChange={(e) => setRegForm({ ...regForm, rcNumber: e.target.value })}
          className="h-10 px-3 input-friendly text-xs"
        />
        <input
          required
          placeholder="Vehicle Plate (MH 04 AB 1234) *"
          value={regForm.vehiclePlate}
          onChange={(e) => setRegForm({ ...regForm, vehiclePlate: e.target.value })}
          className="h-10 px-3 input-friendly text-xs"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-2.5">
        <select
          value={regForm.vehicleType}
          onChange={(e) => setRegForm({ ...regForm, vehicleType: e.target.value })}
          className="h-10 px-3 input-friendly text-xs"
        >
          <option>14FT Open Body</option>
          <option>17FT Closed Truck</option>
          <option>20FT Container</option>
          <option>32FT Multi-Axle</option>
        </select>
        <div className="relative">
          <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            placeholder="Operating City"
            value={regForm.city}
            onChange={(e) => setRegForm({ ...regForm, city: e.target.value })}
            className="w-full h-10 pl-9 pr-3 input-friendly text-xs"
          />
        </div>
      </div>

      {/* Compact 3-Document Upload Strip */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { key: 'aadhaar', label: 'Aadhaar' },
          { key: 'license', label: 'License' },
          { key: 'rc', label: 'Vehicle RC' },
        ].map((doc) => {
          const fileName = documents[`${doc.key}FileName`];
          return (
            <label
              key={doc.key}
              className={`cursor-pointer rounded-xl border border-dashed px-2 py-2 flex flex-col items-center justify-center text-center transition-all ${
                fileName
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
                  : 'border-slate-300 bg-slate-50 hover:border-brand-soft hover:bg-brand-soft text-slate-600'
              }`}
            >
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => handleFileChange(doc.key, e)}
                className="hidden"
              />
              {fileName ? <FileText className="w-4 h-4 mb-0.5" /> : <Upload className="w-4 h-4 mb-0.5" />}
              <span className="text-[10.5px] font-bold truncate max-w-full">
                {fileName || doc.label}
              </span>
            </label>
          );
        })}
      </div>

      <RippleButton
        type="submit"
        disabled={submitting}
        className="btn-shine w-full h-11 rounded-2xl bg-brand-gradient shadow-brand text-white text-xs sm:text-sm font-extrabold"
      >
        {submitting ? 'Submitting KYC...' : 'Submit Driver KYC Application'}
        <ArrowRight className="w-4 h-4" />
      </RippleButton>

      <p className="text-center text-xs text-slate-500">
        Already registered?{' '}
        <button type="button" onClick={() => switchMode(true)} className="font-extrabold text-brand hover:underline">
          Sign In →
        </button>
      </p>
    </form>
  );

  const loginFormContent = (
    <form onSubmit={handleLogin} className="space-y-4">
      <div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold">
          <Truck className="w-3 h-3" /> Partner Driver Portal
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
          Driver Sign In
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Accept open loads, share GPS &amp; track your net payouts.
        </p>
      </div>

      {isLogin && error && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone Number or Email</label>
        <div className="relative">
          <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            required
            value={loginForm.identifier}
            onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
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
            value={loginForm.password}
            onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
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

      <div className="flex items-center justify-between text-xs pt-1">
        <button type="button" onClick={() => setForgotOpen(true)} className="font-bold text-brand hover:underline">
          Forgot password?
        </button>
        <p className="text-slate-500">
          New driver?{' '}
          <button type="button" onClick={() => switchMode(false)} className="font-extrabold text-brand hover:underline">
            Register →
          </button>
        </p>
      </div>
    </form>
  );

  return (
    <div className="min-h-screen flex flex-col">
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

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        {/* DESKTOP: Double-Sliding Split Auth Card (Register LEFT <-> Login RIGHT) */}
        <div
          className={`hidden md:block relative w-full max-w-[1040px] min-h-[650px] bg-white rounded-[32px] border border-slate-200/80 shadow-2xl overflow-hidden ${
            shake ? 'animate-shake' : ''
          }`}
        >
          {/* LEFT PANEL: Driver Registration */}
          <div
            className={`absolute top-0 left-0 w-1/2 h-full px-8 py-6 flex items-center overflow-y-auto transition-all duration-[750ms] ease-[cubic-bezier(0.65,0,0.35,1)] ${
              !isLogin
                ? 'opacity-100 translate-x-0 z-20 pointer-events-auto'
                : 'opacity-0 -translate-x-10 z-10 pointer-events-none'
            }`}
          >
            <div className="w-full">{registerFormContent}</div>
          </div>

          {/* RIGHT PANEL: Driver Login */}
          <div
            className={`absolute top-0 right-0 w-1/2 h-full px-12 py-10 flex items-center transition-all duration-[750ms] ease-[cubic-bezier(0.65,0,0.35,1)] ${
              isLogin
                ? 'opacity-100 translate-x-0 z-20 pointer-events-auto'
                : 'opacity-0 translate-x-10 z-10 pointer-events-none'
            }`}
          >
            <div className="w-full">{loginFormContent}</div>
          </div>

          {/* SLIDING GRADIENT CURTAIN (starts RIGHT for Registration, slowly glides LEFT for Login) */}
          <div
            className={`absolute top-0 left-0 w-1/2 h-full z-30 bg-hero-banner text-white overflow-hidden transition-transform duration-[750ms] ease-[cubic-bezier(0.65,0,0.35,1)] ${
              isLogin ? 'translate-x-0' : 'translate-x-full'
            }`}
          >
            <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/15 blur-2xl animate-blob pointer-events-none" />
            <div
              className="absolute -bottom-20 -left-16 w-72 h-72 rounded-full bg-amber-300/20 blur-3xl animate-blob pointer-events-none"
              style={{ animationDelay: '3s' }}
            />

            <div className="relative z-10 h-full px-10 py-12 flex flex-col justify-between text-center">
              <div className="inline-flex items-center justify-center gap-2 self-center px-3.5 py-1.5 rounded-full bg-white/15 border border-white/25 backdrop-blur-sm text-xs font-extrabold">
                <Truck className="w-3.5 h-3.5" />
                K3 Rides Driver Network
              </div>

              <div className="relative min-h-[220px] flex items-center justify-center">
                {/* Shown during REGISTRATION */}
                <div
                  className={`absolute inset-0 flex flex-col items-center justify-center space-y-4 transition-all duration-[650ms] ease-[cubic-bezier(0.65,0,0.35,1)] ${
                    !isLogin
                      ? 'opacity-100 translate-y-0 pointer-events-auto'
                      : 'opacity-0 translate-y-6 pointer-events-none'
                  }`}
                >
                  <h3 className="text-3xl font-extrabold leading-tight">Already a K3 Driver?</h3>
                  <p className="text-sm text-white/85 max-w-xs leading-relaxed">
                    Sign in to browse open highway loads, accept trips in one tap, and track your net payouts.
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

                {/* Shown during LOGIN */}
                <div
                  className={`absolute inset-0 flex flex-col items-center justify-center space-y-4 transition-all duration-[650ms] ease-[cubic-bezier(0.65,0,0.35,1)] ${
                    isLogin
                      ? 'opacity-100 translate-y-0 pointer-events-auto'
                      : 'opacity-0 -translate-y-6 pointer-events-none'
                  }`}
                >
                  <h3 className="text-3xl font-extrabold leading-tight">Drive With K3 Rides!</h3>
                  <p className="text-sm text-white/85 max-w-xs leading-relaxed">
                    Register your truck with Aadhaar, License &amp; RC to get verified and earn up to 98% per trip.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode(false)}
                    className="btn-press btn-shine mt-2 inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-white text-slate-900 font-extrabold text-sm shadow-xl"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Register Truck
                  </button>
                </div>
              </div>

              <p className="text-[11.5px] font-semibold text-white/80">
                Direct Trip Payouts • Live GPS • Pan-India Freight Loads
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
          <div key={isLogin ? 'drv-login' : 'drv-reg'} className="animate-page-enter">
            {isLogin ? loginFormContent : registerFormContent}
          </div>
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
