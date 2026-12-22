import React, { useEffect, useState } from 'react';
import { CreditCard, Plus, CheckCircle2, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import Modal from '../../components/Modal';
import RippleButton from '../../components/RippleButton';
import AnimatedNumber from '../../components/AnimatedNumber';
import { useToast } from '../../components/Toast';

export default function SubscriptionsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState({ plans: [], subscriptionRevenueTotal: 0, totalActiveSubscribers: 0 });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    audience: 'Driver',
    price: '999',
    durationDays: '30',
    badge: '',
    features: '',
  });

  async function load() {
    setData(await api.getSubscriptions());
  }

  useEffect(() => {
    load().catch((e) => showToast(e.message, 'error'));
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    try {
      await api.createSubscription(form);
      showToast('Subscription plan created');
      setOpen(false);
      setForm({ name: '', audience: 'Driver', price: '999', durationDays: '30', badge: '', features: '' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function toggleActive(plan) {
    await api.updateSubscription(plan._id, { active: !plan.active });
    showToast(`${plan.name} ${!plan.active ? 'enabled' : 'disabled'}`);
    load();
  }

  async function remove(plan) {
    await api.deleteSubscription(plan._id);
    showToast(`Deleted ${plan.name}`);
    load();
  }

  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="card-interactive p-5 animate-fade-in-up stagger-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Subscription Revenue</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">
            <AnimatedNumber value={data.subscriptionRevenueTotal || 0} prefix="₹" />
          </p>
        </div>
        <div className="card-interactive p-5 animate-fade-in-up stagger-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Active Subscribers</p>
          <p className="text-3xl font-extrabold text-brand mt-2">
            <AnimatedNumber value={data.totalActiveSubscribers || 0} />
          </p>
        </div>
        <div className="card-interactive p-5 flex items-center justify-between animate-fade-in-up stagger-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Published Plans</p>
            <p className="text-3xl font-extrabold text-emerald-700 mt-2">
              <AnimatedNumber value={data.plans.length} />
            </p>
          </div>
          <RippleButton
            onClick={() => setOpen(true)}
            className="btn-shine px-4 py-2.5 rounded-xl bg-[#0f172a] text-white text-xs font-bold hover:bg-slate-800 shadow-sm"
          >
            <Plus className="w-4 h-4" /> New Plan
          </RippleButton>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {data.plans.map((plan, i) => (
          <div
            key={plan._id}
            style={{ animationDelay: `${i * 65}ms` }}
            className={`rounded-3xl border p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl animate-fade-in-up ${
              plan.badge === 'Popular'
                ? 'bg-gradient-to-br from-[#2e1065] via-[#4c1d95] to-[#831843] text-white border-brand-soft shadow-lg shadow-blue-950/20'
                : 'bg-white border-slate-200/80 shadow-card hover:border-brand-soft'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${plan.badge === 'Popular' ? 'text-blue-300' : 'text-brand'}`}>
                  <CreditCard className="w-4 h-4" /> {plan.audience}
                </span>
                {plan.badge && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[11px] font-bold">
                    {plan.badge}
                  </span>
                )}
              </div>

              <h3 className="text-xl font-extrabold">{plan.name}</h3>
              <p className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold tabular-nums">₹{plan.price}</span>
                <span className={`text-xs ${plan.badge === 'Popular' ? 'text-slate-400' : 'text-slate-500'}`}>
                  / {plan.durationDays} days
                </span>
              </p>

              <p className={`text-xs mt-2 ${plan.badge === 'Popular' ? 'text-slate-300' : 'text-slate-500'}`}>
                {plan.activeSubscribers} active subscribers
              </p>

              <ul className="mt-4 space-y-2">
                {(plan.features || []).map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs">
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${plan.badge === 'Popular' ? 'text-emerald-400' : 'text-emerald-600'}`} />
                    <span className={plan.badge === 'Popular' ? 'text-slate-200' : 'text-slate-600'}>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-between gap-2 pt-5 mt-5 border-t border-slate-200/20">
              <button
                onClick={() => toggleActive(plan)}
                className={`btn-press px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                  plan.active
                    ? 'bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
                    : 'bg-slate-500/20 text-slate-400 hover:bg-slate-500/30'
                }`}
              >
                {plan.active ? 'Active' : 'Paused'}
              </button>
              <button
                onClick={() => remove(plan)}
                className="action-icon-btn bg-rose-500/15 text-rose-500 hover:bg-rose-600 hover:text-white"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Subscription Plan">
        <form onSubmit={handleAdd} className="space-y-3">
          <input required placeholder="Plan Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-10 px-3 input-friendly" />
          <div className="grid sm:grid-cols-3 gap-3">
            <select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} className="h-10 px-3 input-friendly">
              <option>Driver</option>
              <option>Fleet Owner</option>
              <option>Shipper</option>
            </select>
            <input required type="number" placeholder="Price (₹)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="h-10 px-3 input-friendly" />
            <input type="number" placeholder="Days" value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: e.target.value })} className="h-10 px-3 input-friendly" />
          </div>
          <input placeholder="Badge (e.g., Popular, Pro)" value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} className="w-full h-10 px-3 input-friendly" />
          <textarea rows={3} placeholder="Features (one per line)" value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} className="w-full p-3 input-friendly" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-press px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <RippleButton type="submit" className="btn-shine px-5 py-2 rounded-xl bg-brand-gradient text-white text-xs font-bold">Save Plan</RippleButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
