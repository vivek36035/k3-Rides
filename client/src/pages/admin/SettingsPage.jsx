import React, { useEffect, useState } from 'react';
import { Save, BellRing, Shield } from 'lucide-react';
import { api } from '../../api/client';
import RippleButton from '../../components/RippleButton';
import { useToast } from '../../components/Toast';

export default function SettingsPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getSettings()
      .then((res) => {
        setForm(res.settings);
      })
      .catch((e) => showToast(e.message, 'error'));
  }, []);

  if (!form) {
    return (
      <div className="max-w-4xl space-y-5">
        <div className="h-24 rounded-3xl skeleton-shimmer" />
        <div className="h-56 rounded-3xl skeleton-shimmer" />
      </div>
    );
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateSettings(form);
      setForm(res.settings);
      showToast('Platform settings saved');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-5">
      {/* General Brand Settings */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 space-y-4 animate-fade-in-up stagger-2">
        <div className="flex items-center gap-2 font-extrabold text-slate-900">
          <Shield className="w-4 h-4 text-brand" />
          Organization &amp; Support
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Company Name</label>
            <input value={form.companyName || ''} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="w-full h-10 px-3 input-friendly" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Brand Mark</label>
            <input value={form.brandName || ''} onChange={(e) => setForm({ ...form, brandName: e.target.value })} className="w-full h-10 px-3 input-friendly" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Support Email</label>
            <input value={form.supportEmail || ''} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} className="w-full h-10 px-3 input-friendly" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Support Phone</label>
            <input value={form.supportPhone || ''} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} className="w-full h-10 px-3 input-friendly" />
          </div>
        </div>
      </div>

      {/* Alerts & Automation with Smooth Animated Toggle Switches */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 space-y-4 animate-fade-in-up stagger-3">
        <div className="flex items-center gap-2 font-extrabold text-slate-900">
          <BellRing className="w-4 h-4 text-brand" />
          Alerts &amp; Operations Automation
        </div>

        <div className="space-y-3 text-sm">
          {[
            { key: 'kycAlertEmail', label: 'Send email alerts when a new driver submits KYC documents' },
            { key: 'disputeSms', label: 'Send SMS escalation when a trip is force-cancelled' },
            { key: 'dailyLedgerReport', label: 'Generate daily K3 Ledger & commission summary' },
          ].map((item) => {
            const checked = !!form.notifications?.[item.key];
            return (
              <button
                type="button"
                key={item.key}
                onClick={() =>
                  setForm({
                    ...form,
                    notifications: { ...form.notifications, [item.key]: !checked },
                  })
                }
                className="w-full flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/70 hover:border-brand-soft hover:bg-blue-50/30 active:scale-[0.99] transition-all text-left"
              >
                <span className="text-xs sm:text-sm font-semibold text-slate-700 pr-4">{item.label}</span>
                <span
                  className={`relative w-11 h-6 rounded-full shrink-0 transition-colors duration-300 ${
                    checked ? 'bg-brand-gradient' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-300 ${
                      checked ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
              </button>
            );
          })}
        </div>

        <div className="pt-2">
          <RippleButton
            type="submit"
            disabled={saving}
            className="btn-shine px-5 py-2.5 rounded-xl bg-brand-gradient shadow-brand text-white text-sm font-bold shadow-md shadow-brand"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Platform Settings'}
          </RippleButton>
        </div>
      </div>
    </form>
  );
}
