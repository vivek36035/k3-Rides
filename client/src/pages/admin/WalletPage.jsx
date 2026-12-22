import React, { useEffect, useState } from 'react';
import { Wallet, ArrowUpRight, ArrowDownLeft, Plus, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api } from '../../api/client';
import Modal from '../../components/Modal';
import RippleButton from '../../components/RippleButton';
import AnimatedNumber from '../../components/AnimatedNumber';
import { useToast } from '../../components/Toast';

export default function WalletPage() {
  const { showToast } = useToast();
  const [data, setData] = useState({ summary: {}, transactions: [] });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    partyName: '',
    category: 'Commission Fee',
    type: 'credit',
    amount: '',
    note: '',
    settlePendingDues: false,
  });

  async function load() {
    setData(await api.getWallet());
  }

  useEffect(() => {
    load().catch((e) => showToast(e.message, 'error'));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await api.addWalletTransaction({ ...form, amount: Number(form.amount) });
      showToast('Ledger entry recorded');
      setOpen(false);
      setForm({ partyName: '', category: 'Commission Fee', type: 'credit', amount: '', note: '', settlePendingDues: false });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function settleDues() {
    const due = Number(data.summary?.pendingK3Dues || 0);
    if (due <= 0) return;
    await api.addWalletTransaction({
      partyName: 'K3 Pending Dues Settlement',
      category: 'Due Settlement',
      type: 'credit',
      amount: due,
      note: 'One-click settlement of pending K3 dues',
      settlePendingDues: true,
    });
    showToast(`Settled ₹${due} in pending K3 dues!`);
    load();
  }

  const s = data.summary || {};
  const chartData = [...(data.transactions || [])]
    .reverse()
    .map((t, idx) => ({
      name: `#${idx + 1}`,
      amount: t.type === 'credit' ? t.amount : -t.amount,
    }));

  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="card-interactive p-5 animate-fade-in-up stagger-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Pending K3 Dues</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-1.5">
            <AnimatedNumber value={s.pendingK3Dues || 0} prefix="₹" />
          </p>
          {Number(s.pendingK3Dues || 0) > 0 && (
            <button
              onClick={settleDues}
              className="btn-press mt-3 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-600 hover:text-white"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Settle Dues
            </button>
          )}
        </div>
        <div className="card-interactive p-5 animate-fade-in-up stagger-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">K3 Fees Collected</p>
          <p className="text-3xl font-extrabold text-brand mt-1.5">
            <AnimatedNumber value={s.feesCollectedTotal || 0} prefix="₹" />
          </p>
        </div>
        <div className="card-interactive p-5 animate-fade-in-up stagger-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Subscription Revenue</p>
          <p className="text-3xl font-extrabold text-purple-700 mt-1.5">
            <AnimatedNumber value={s.subscriptionRevenueTotal || 0} prefix="₹" />
          </p>
        </div>
        <div className="card-interactive p-5 animate-fade-in-up stagger-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Admin Wallet</p>
          <p className="text-3xl font-extrabold text-[#0f764a] mt-1.5">
            <AnimatedNumber value={s.adminWalletBalance || 0} prefix="₹" decimals={2} />
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 animate-fade-in-up stagger-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-[#0f764a] flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
            <h2 className="text-base font-extrabold text-slate-900">Ledger Cashflow Pulse</h2>
          </div>
          <RippleButton
            onClick={() => setOpen(true)}
            className="btn-shine px-4 py-2 rounded-xl bg-[#0f764a] hover:bg-[#0b5f3b] text-white text-xs font-bold shadow-md shadow-emerald-700/20"
          >
            <Plus className="w-4 h-4" /> Record Ledger Entry
          </RippleButton>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="k3Green" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip />
              <Area type="monotone" dataKey="amount" stroke="#7c3aed" strokeWidth={2.5} fill="url(#k3Green)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card overflow-hidden animate-fade-in-up stagger-3">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-4">Ref ID</th>
                <th className="px-5 py-4">Party / Note</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {data.transactions.map((t) => (
                <tr key={t._id} className="table-row-hover">
                  <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-700">{t.referenceId}</td>
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-slate-900 text-xs">{t.partyName}</p>
                    <p className="text-[11px] text-slate-500">{t.note}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs font-semibold text-slate-700">{t.category}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize border ${
                        t.status === 'settled'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <span
                      className={`inline-flex items-center gap-1 font-extrabold text-sm tabular-nums ${
                        t.type === 'credit' ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {t.type === 'credit' ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                      {t.type === 'credit' ? '+' : '-'}₹{Number(t.amount).toLocaleString('en-IN')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Record Ledger Entry">
        <form onSubmit={handleSubmit} className="space-y-3">
          <input required placeholder="Party / Driver Name *" value={form.partyName} onChange={(e) => setForm({ ...form, partyName: e.target.value })} className="w-full h-10 px-3 input-friendly" />
          <div className="grid sm:grid-cols-3 gap-3">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="h-10 px-3 input-friendly">
              <option>Commission Fee</option>
              <option>Subscription</option>
              <option>Due Settlement</option>
              <option>Payout</option>
              <option>Adjustment</option>
            </select>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="h-10 px-3 input-friendly">
              <option value="credit">Credit (+)</option>
              <option value="debit">Debit (-)</option>
            </select>
            <input required type="number" step="0.5" placeholder="Amount (₹)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="h-10 px-3 input-friendly" />
          </div>
          <input placeholder="Transaction note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="w-full h-10 px-3 input-friendly" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-press px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <RippleButton type="submit" className="btn-shine px-5 py-2 rounded-xl bg-[#0f764a] text-white text-xs font-bold">Record Entry</RippleButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
