import React, { useEffect, useState } from 'react';
import { Percent, Save, Calculator } from 'lucide-react';
import { api } from '../../api/client';
import RippleButton from '../../components/RippleButton';
import AnimatedNumber from '../../components/AnimatedNumber';
import { useToast } from '../../components/Toast';

export default function CommissionPage() {
  const { showToast } = useToast();
  const [globalRate, setGlobalRate] = useState(2);
  const [feesCollected, setFeesCollected] = useState(1691);
  const [categories, setCategories] = useState([]);
  const [sampleFare, setSampleFare] = useState(25000);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getCommission()
      .then((res) => {
        setGlobalRate(res.globalCommissionRate);
        setFeesCollected(res.feesCollectedTotal);
        setCategories(res.categoryCommissions || []);
      })
      .catch((e) => showToast(e.message, 'error'));
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateCommission({
        globalCommissionRate: Number(globalRate),
        categoryCommissions: categories,
      });
      showToast(`Global commission updated to ${globalRate}%`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function updateCat(idx, field, val) {
    setCategories((prev) => prev.map((c, i) => (i === idx ? { ...c, [field]: Number(val) } : c)));
  }

  const estimatedFee = Math.round((Number(sampleFare || 0) * Number(globalRate || 0)) / 100);

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <form onSubmit={handleSave} className="lg:col-span-8 space-y-5">
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 animate-fade-in-up stagger-1">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-2xl bg-brand-soft text-brand flex items-center justify-center">
              <Percent className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Global Platform Commission</h2>
              <p className="text-xs text-slate-500">Default fee applied automatically to every booked load.</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <input
                type="range"
                min="0"
                max="15"
                step="0.25"
                value={globalRate}
                onChange={(e) => setGlobalRate(e.target.value)}
                className="w-full accent-violet-600 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-semibold text-slate-400 mt-1">
                <span>0%</span>
                <span>5%</span>
                <span>10%</span>
                <span>15%</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="0.25"
                min="0"
                max="25"
                value={globalRate}
                onChange={(e) => setGlobalRate(e.target.value)}
                className="w-24 h-12 px-3 input-friendly text-xl font-extrabold text-center text-brand"
              />
              <span className="text-xl font-bold text-slate-500">%</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 animate-fade-in-up stagger-2">
          <h3 className="text-base font-extrabold text-slate-900 mb-4">Vehicle Category Overrides</h3>
          <div className="space-y-3">
            {categories.map((cat, idx) => (
              <div
                key={cat.vehicleCategory}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 hover:border-brand-soft hover:bg-blue-50/30 transition-all"
              >
                <span className="font-bold text-sm text-slate-800">{cat.vehicleCategory}</span>
                <div className="flex items-center gap-3 text-xs">
                  <label className="flex items-center gap-1.5 font-semibold text-slate-600">
                    Rate %
                    <input
                      type="number"
                      step="0.1"
                      value={cat.ratePercent}
                      onChange={(e) => updateCat(idx, 'ratePercent', e.target.value)}
                      className="w-20 h-9 px-2 input-friendly font-bold text-slate-900"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 font-semibold text-slate-600">
                    Min Fee ₹
                    <input
                      type="number"
                      value={cat.minFee}
                      onChange={(e) => updateCat(idx, 'minFee', e.target.value)}
                      className="w-20 h-9 px-2 input-friendly font-bold text-slate-900"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <RippleButton
            type="submit"
            disabled={saving}
            className="btn-shine mt-5 px-5 py-2.5 rounded-xl bg-brand-gradient shadow-brand text-white text-sm font-bold shadow-md shadow-brand"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Commission Rules'}
          </RippleButton>
        </div>
      </form>

      <div className="lg:col-span-4 space-y-5">
        <div className="kpi-tile stat-card-drivers p-6 text-white animate-fade-in-up stagger-2">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-100/80">Total K3 Fees Collected</p>
          <p className="text-4xl font-extrabold mt-2">
            <AnimatedNumber value={feesCollected} prefix="₹" />
          </p>
          <p className="text-xs text-blue-100/80 mt-2">Synced live with Dashboard Ledger</p>
        </div>

        <div className="card-interactive p-6 animate-fade-in-up stagger-3">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm mb-3">
            <Calculator className="w-4 h-4 text-brand" />
            Fee Simulator
          </div>
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">Sample Trip Fare (₹)</label>
          <input
            type="number"
            value={sampleFare}
            onChange={(e) => setSampleFare(e.target.value)}
            className="w-full h-11 px-3 input-friendly font-extrabold text-base"
          />
          <div className="mt-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-2">
            <div className="flex justify-between text-emerald-900">
              <span>K3 Commission ({globalRate}%)</span>
              <strong className="tabular-nums text-sm">₹{estimatedFee.toLocaleString('en-IN')}</strong>
            </div>
            <div className="flex justify-between text-slate-700 pt-2 border-t border-emerald-200">
              <span>Driver Net Payout</span>
              <strong className="tabular-nums text-sm">₹{Math.max(0, Number(sampleFare) - estimatedFee).toLocaleString('en-IN')}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
