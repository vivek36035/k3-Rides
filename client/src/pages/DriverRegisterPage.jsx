import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldCheck,
  Upload,
  CheckCircle2,
  FileText,
  Truck,
  User,
  Phone,
  Mail,
  MapPin,
  ArrowRight,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
} from 'lucide-react';
import K3Logo from '../components/K3Logo';
import ThemeSwitcher from '../components/ThemeSwitcher';
import RippleButton from '../components/RippleButton';
import { api } from '../api/client';
import { useToast } from '../components/Toast';

export default function DriverRegisterPage() {
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [submittedDriver, setSubmittedDriver] = useState(null);
  const [form, setForm] = useState({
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
      setDocuments((prev) => ({
        ...prev,
        [nameKey]: file.name,
        [previewKey]: '',
      }));
    }
    showToast(`Attached ${file.name}`, 'info');
  }

  async function handleSendOtp() {
    if (!form.email || !form.email.includes('@')) {
      showToast('Please enter a valid email address first', 'error');
      return;
    }
    setSendingOtp(true);
    try {
      const res = await api.sendOtp(form.email, 'register_driver');
      setOtpSent(true);
      setOtpVerified(false);
      showToast(res.message || '6-digit OTP sent to your email!');
    } catch (err) {
      showToast(err.message || 'Could not send OTP', 'error');
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyOtp() {
    if (!form.email || !form.email.includes('@')) {
      showToast('Please enter a valid email address first', 'error');
      return;
    }
    if (!/^\d{6}$/.test(String(form.otp || '').trim())) {
      showToast('Please enter the 6-digit OTP code first', 'error');
      return;
    }
    setVerifyingOtp(true);
    try {
      const res = await api.verifyOtp(form.email, 'register_driver', form.otp);
      setOtpVerified(true);
      showToast(res.message || 'Email OTP verified!');
    } catch (err) {
      setOtpVerified(false);
      showToast(err.message || 'Invalid OTP', 'error');
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!otpVerified) {
      showToast('Please click "Verify OTP" to verify your email before submitting.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.registerDriverPublic({ ...form, documents });
      setSubmittedDriver(res.driver);
      showToast('Registration submitted! Pending Admin KYC verification.');
    } catch (err) {
      showToast(err.message || 'Registration failed', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 glass-panel border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-[70px] flex items-center justify-between gap-4">
          <Link to="/" className="hover:scale-[1.03] transition-transform">
            <K3Logo size="md" showWordmark />
          </Link>
          <div className="flex items-center gap-3">
            <ThemeSwitcher compact />
            <Link
              to="/"
              className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:text-brand hover:border-brand-soft"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back Home
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-5 sm:px-8 py-10">
        {submittedDriver ? (
          <div className="bg-white rounded-3xl border border-emerald-200 shadow-xl p-8 sm:p-10 text-center animate-bounce-in">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center mx-auto mb-5 shadow-lg">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Registration Submitted for KYC!
            </h1>
            <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
              Thank you, <strong>{submittedDriver.name}</strong>. Your vehicle{' '}
              <strong>{submittedDriver.vehiclePlate}</strong> and KYC documents have been sent directly to the K3 Rides Admin verification queue.
            </p>

            <div className="mt-6 max-w-md mx-auto grid grid-cols-2 gap-3 text-left text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400">KYC Status</span>
                <p className="font-extrabold text-amber-600 uppercase mt-0.5">
                  {submittedDriver.kycStatus}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400">Vehicle Plate</span>
                <p className="font-extrabold text-slate-900 mt-0.5">{submittedDriver.vehiclePlate}</p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/driver/login"
                className="btn-press btn-shine inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-brand-gradient text-white text-sm font-extrabold shadow-brand"
              >
                Driver Portal Login <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/"
                className="btn-press px-5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold"
              >
                Return to Website
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in-up">
            <div className="text-center max-w-2xl mx-auto">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-brand-soft text-brand text-xs font-extrabold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Partner Onboarding
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 mt-3">
                Register as a K3 Rides Driver
              </h1>
              <p className="text-sm text-slate-600 mt-2">
                Submit your personal details, vehicle information, and upload your Aadhaar, Driving License &amp; RC documents. Our admin team reviews applications quickly.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6 sm:p-8 space-y-6"
            >
              {/* Step 1: Personal Info */}
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 mb-3.5">
                  <span className="w-6 h-6 rounded-lg bg-brand-gradient text-white text-[11px] flex items-center justify-center">
                    1
                  </span>
                  Personal Details
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      placeholder="Full Name *"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full h-11 pl-10 pr-3 input-friendly"
                    />
                  </div>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      placeholder="Phone Number (+91 ...) *"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full h-11 pl-10 pr-3 input-friendly"
                    />
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        required
                        type="email"
                        placeholder="Email Address *"
                        value={form.email}
                        onChange={(e) => {
                          setForm({ ...form, email: e.target.value });
                          setOtpSent(false);
                          setOtpVerified(false);
                        }}
                        className="w-full h-11 pl-10 pr-3 input-friendly"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={sendingOtp}
                      className="btn-press px-3.5 h-11 rounded-2xl bg-brand-soft text-brand border border-brand-soft text-xs font-extrabold hover-brand-gradient shrink-0"
                    >
                      {sendingOtp ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send OTP'}
                    </button>
                  </div>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      placeholder="Operating City *"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full h-11 pl-10 pr-3 input-friendly"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          required
                          maxLength={6}
                          disabled={otpVerified}
                          placeholder="Enter 6-Digit Email OTP *"
                          value={form.otp}
                          onChange={(e) => {
                            setForm({ ...form, otp: e.target.value.replace(/\D/g, '') });
                            setOtpVerified(false);
                          }}
                          className="w-full h-11 pl-10 pr-3 input-friendly font-mono font-bold tracking-widest disabled:bg-emerald-50/70 disabled:text-emerald-800 disabled:border-emerald-300"
                        />
                      </div>
                      {otpVerified ? (
                        <span className="inline-flex items-center gap-1 px-3.5 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold shrink-0">
                          <CheckCircle2 className="w-4 h-4" /> Verified
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleVerifyOtp}
                          disabled={verifyingOtp || form.otp.length !== 6}
                          className="btn-press px-3.5 h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shrink-0 disabled:opacity-50"
                        >
                          {verifyingOtp ? 'Checking...' : 'Verify OTP'}
                        </button>
                      )}
                    </div>
                    {otpVerified && (
                      <p className="text-[11px] font-bold text-emerald-700 pl-1">
                        Email verified successfully — you can now complete registration.
                      </p>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      type={showPass ? 'text' : 'password'}
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Create Driver Portal Password (min 6 characters) *"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full h-11 pl-10 pr-11 input-friendly"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Step 2: Vehicle & ID Numbers */}
              <div className="pt-5 border-t border-slate-100">
                <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 mb-3.5">
                  <span className="w-6 h-6 rounded-lg bg-brand-gradient text-white text-[11px] flex items-center justify-center">
                    2
                  </span>
                  Vehicle &amp; Document Numbers
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input
                    required
                    placeholder="Aadhaar Number (XXXX-XXXX-1234) *"
                    value={form.aadhaarNumber}
                    onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })}
                    className="h-11 px-3.5 input-friendly"
                  />
                  <input
                    required
                    placeholder="Driving License Number *"
                    value={form.licenseNumber}
                    onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                    className="h-11 px-3.5 input-friendly"
                  />
                  <input
                    required
                    placeholder="Vehicle RC Number *"
                    value={form.rcNumber}
                    onChange={(e) => setForm({ ...form, rcNumber: e.target.value })}
                    className="h-11 px-3.5 input-friendly"
                  />
                  <input
                    required
                    placeholder="Vehicle Plate (e.g., MH 04 AB 1234) *"
                    value={form.vehiclePlate}
                    onChange={(e) => setForm({ ...form, vehiclePlate: e.target.value })}
                    className="h-11 px-3.5 input-friendly"
                  />
                  <div className="sm:col-span-2 relative">
                    <Truck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <select
                      value={form.vehicleType}
                      onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                      className="w-full h-11 pl-10 pr-3 input-friendly"
                    >
                      <option>14FT Open Body</option>
                      <option>17FT Closed Truck</option>
                      <option>20FT Container</option>
                      <option>32FT Multi-Axle</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Step 3: Upload Documents */}
              <div className="pt-5 border-t border-slate-100">
                <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 mb-3.5">
                  <span className="w-6 h-6 rounded-lg bg-brand-gradient text-white text-[11px] flex items-center justify-center">
                    3
                  </span>
                  Upload KYC Documents (Image or PDF, max 1.5 MB each)
                </h2>
                <div className="grid sm:grid-cols-3 gap-4">
                  {[
                    { key: 'aadhaar', label: 'Aadhaar Card' },
                    { key: 'license', label: 'Driving License' },
                    { key: 'rc', label: 'Vehicle RC' },
                  ].map((doc) => {
                    const fileName = documents[`${doc.key}FileName`];
                    const preview = documents[`${doc.key}Preview`];
                    return (
                      <label
                        key={doc.key}
                        className={`group cursor-pointer rounded-2xl border-2 border-dashed p-4 flex flex-col items-center justify-center text-center min-h-[140px] transition-all hover:-translate-y-1 ${
                          fileName
                            ? 'border-emerald-400 bg-emerald-50/60'
                            : 'border-slate-300 bg-slate-50/60 hover:border-brand-soft hover:bg-brand-soft'
                        }`}
                      >
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          onChange={(e) => handleFileChange(doc.key, e)}
                          className="hidden"
                        />
                        {preview ? (
                          <img
                            src={preview}
                            alt={doc.label}
                            className="w-full h-20 object-cover rounded-xl mb-2 border border-emerald-200"
                          />
                        ) : fileName ? (
                          <FileText className="w-8 h-8 text-emerald-600 mb-2" />
                        ) : (
                          <Upload className="w-7 h-7 text-slate-400 group-hover:text-brand mb-2 transition-colors" />
                        )}
                        <span className="text-xs font-extrabold text-slate-800">{doc.label}</span>
                        <span className="text-[11px] text-slate-500 mt-0.5 truncate max-w-full px-1">
                          {fileName || 'Click to upload'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <RippleButton
                type="submit"
                disabled={submitting}
                className="btn-shine w-full h-12 rounded-2xl bg-brand-gradient shadow-brand disabled:opacity-60 text-white font-extrabold text-sm"
              >
                {submitting ? 'Submitting Registration...' : 'Submit Driver KYC Application'}
                <ArrowRight className="w-4 h-4" />
              </RippleButton>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
