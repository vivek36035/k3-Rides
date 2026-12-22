import React, { useState } from 'react';
import { Mail, KeyRound, Lock, ArrowRight, CheckCircle2 } from 'lucide-react';
import Modal from './Modal';
import RippleButton from './RippleButton';
import { api } from '../api/client';
import { useToast } from './Toast';

export default function ForgotPasswordModal({ open, onClose, role = 'customer', titleLabel = 'Account' }) {
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function handleClose() {
    setStep(1);
    setError('');
    setOtp('');
    setNewPassword('');
    onClose?.();
  }

  async function handleSendOtp(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.sendOtp(email, `reset_${role}`);
      showToast(res.message || 'OTP sent to your email!');
      setStep(2);
    } catch (err) {
      setError(err.message || 'Could not send OTP');
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.resetPasswordWithOtp({ email, role, otp, newPassword });
      showToast(res.message || 'Password updated!');
      handleClose();
    } catch (err) {
      setError(err.message || 'Invalid or expired OTP');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={`Reset ${titleLabel} Password`}
      subtitle="Verify your identity with a 6-digit Email OTP"
      size="sm"
    >
      {error && (
        <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {error}
        </div>
      )}

      {step === 1 ? (
        <form onSubmit={handleSendOtp} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Registered Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your registered email"
                className="w-full h-11 pl-10 pr-3 input-friendly"
              />
            </div>
          </div>

          <RippleButton
            type="submit"
            disabled={loading}
            className="btn-shine w-full h-11 rounded-2xl bg-brand-gradient shadow-brand text-white text-xs font-extrabold"
          >
            {loading ? 'Sending OTP...' : 'Send 6-Digit Email OTP'}
            <ArrowRight className="w-4 h-4" />
          </RippleButton>
        </form>
      ) : (
        <form onSubmit={handleReset} className="space-y-4">
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              OTP sent to <strong>{email}</strong> (expires in 10 min)
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">6-Digit OTP Code</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit OTP"
                className="w-full h-11 pl-10 pr-3 input-friendly font-mono font-extrabold tracking-widest"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">New Password (min 6 chars)</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full h-11 pl-10 pr-3 input-friendly"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="btn-press px-3 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800"
            >
              ← Resend OTP
            </button>
            <RippleButton
              type="submit"
              disabled={loading}
              className="btn-shine px-5 h-11 rounded-2xl bg-brand-gradient shadow-brand text-white text-xs font-extrabold"
            >
              {loading ? 'Updating...' : 'Reset Password'}
            </RippleButton>
          </div>
        </form>
      )}
    </Modal>
  );
}
