import React, { useEffect, useState } from 'react';
import { Users, Ban, CheckCircle2, Plus, Mail, Phone, Search } from 'lucide-react';
import { api } from '../../api/client';
import Modal from '../../components/Modal';
import RippleButton from '../../components/RippleButton';
import { useToast } from '../../components/Toast';

export default function CustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', company: '', phone: '', email: '', city: '', gstNumber: '' });

  async function load() {
    setCustomers(await api.getCustomers());
  }

  useEffect(() => {
    load().catch((e) => showToast(e.message, 'error'));
  }, []);

  async function updateStatus(c, status) {
    await api.updateCustomerStatus(c._id, status);
    showToast(`${c.company} marked as ${status}`);
    load();
  }

  async function handleAdd(e) {
    e.preventDefault();
    try {
      await api.createCustomer(form);
      showToast('Customer shipper added');
      setOpen(false);
      setForm({ name: '', company: '', phone: '', email: '', city: '', gstNumber: '' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const filtered = customers.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return c.company.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Cargo Shippers &amp; Customers</h2>
            <p className="text-xs text-slate-500">
              {customers.filter((c) => c.status === 'active').length} active •{' '}
              {customers.filter((c) => c.status !== 'active').length} blocked/suspended
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search company, city..." className="h-10 pl-9 pr-3 w-52 input-friendly text-xs" />
          </div>
          <RippleButton onClick={() => setOpen(true)} className="btn-shine px-4 py-2.5 rounded-xl bg-[#0f172a] text-white text-xs font-bold shadow-sm">
            <Plus className="w-4 h-4" /> Add Shipper
          </RippleButton>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card overflow-hidden animate-fade-in-up stagger-1">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-4">Company / Contact</th>
                <th className="px-5 py-4">Contact Info</th>
                <th className="px-5 py-4">City / GST</th>
                <th className="px-5 py-4">Bookings &amp; Spend</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Governance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((c) => (
                <tr key={c._id} className="table-row-hover group">
                  <td className="px-5 py-4">
                    <p className="font-bold text-slate-900 group-hover:text-brand transition-colors">{c.company}</p>
                    <p className="text-xs text-slate-500">{c.name}</p>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-600 space-y-0.5">
                    <p className="flex items-center gap-1"><Mail className="w-3 h-3" /> {c.email}</p>
                    <p className="flex items-center gap-1"><Phone className="w-3 h-3" /> {c.phone}</p>
                  </td>
                  <td className="px-5 py-4 text-xs">
                    <p className="font-bold text-slate-800">{c.city}</p>
                    <p className="text-slate-400 font-mono">{c.gstNumber || 'N/A'}</p>
                  </td>
                  <td className="px-5 py-4 text-xs">
                    <p className="font-extrabold text-slate-900 tabular-nums">₹{(c.totalSpend || 0).toLocaleString('en-IN')}</p>
                    <p className="text-slate-500">{c.totalBookings || 0} bookings</p>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize border ${
                        c.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    {c.status === 'active' ? (
                      <button
                        onClick={() => updateStatus(c, 'blocked')}
                        className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white text-xs font-bold"
                      >
                        <Ban className="w-3.5 h-3.5" /> Suspend
                      </button>
                    ) : (
                      <button
                        onClick={() => updateStatus(c, 'active')}
                        className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white text-xs font-bold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Reactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Shipper Account">
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <input required placeholder="Contact Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-10 px-3 input-friendly" />
            <input required placeholder="Company Name *" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="h-10 px-3 input-friendly" />
            <input required placeholder="Phone *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="h-10 px-3 input-friendly" />
            <input required type="email" placeholder="Email *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-10 px-3 input-friendly" />
            <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="h-10 px-3 input-friendly" />
            <input placeholder="GST Number" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} className="h-10 px-3 input-friendly" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-press px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <RippleButton type="submit" className="btn-shine px-5 py-2 rounded-xl bg-brand-gradient text-white text-xs font-bold">Add Customer</RippleButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
