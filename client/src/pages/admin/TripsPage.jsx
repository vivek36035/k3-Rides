import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Plus,
  CheckCircle2,
  XCircle,
  Radio,
  Search,
  Truck,
  Wallet,
  CreditCard,
} from 'lucide-react';
import { api } from '../../api/client';
import Modal from '../../components/Modal';
import RippleButton from '../../components/RippleButton';
import EmptyState from '../../components/EmptyState';
import { useToast } from '../../components/Toast';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function TripsPage() {
  const { showToast } = useToast();
  const [trips, setTrips] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    origin: '',
    destination: '',
    customerName: '',
    customerPhone: '+91 98211 10203',
    driverName: 'Rajesh Sharma',
    vehicleType: '20FT Container',
    loadWeightTons: '12',
    material: 'General Cargo',
    fareAmount: '22000',
    status: 'live',
  });

  async function load() {
    const [tripList, driverList] = await Promise.all([
      api.getTrips(filter),
      api.getDrivers('all'),
    ]);
    setTrips(tripList);
    setDrivers(driverList);
  }

  async function handleAssignDriver(trip, driverName) {
    try {
      await api.updateTripStatus(trip._id, { status: trip.status, driverName });
      showToast(
        driverName === 'Pending Assignment'
          ? `Unassigned driver from ${trip.bookingCode}`
          : `Assigned ${driverName} to ${trip.bookingCode}`
      );
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  useEffect(() => {
    load().catch((e) => showToast(e.message, 'error'));
  }, [filter]);

  async function updateStatus(t, status) {
    await api.updateTripStatus(t._id, { status });
    showToast(`Trip ${t.bookingCode} → ${status.toUpperCase()}`);
    load();
  }

  async function handleCustomerPaid(t) {
    try {
      await api.markCustomerPaid(t._id, 'Cash on Delivery');
      showToast(`Customer payment marked PAID for ${t.bookingCode}`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handlePayDriver(t) {
    try {
      const res = await api.payDriver(t._id);
      showToast(res.message || `Released payout to ${t.driverName}`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    try {
      await api.createTrip(form);
      showToast('Trip created and dispatched');
      setOpen(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const filtered = trips.filter((t) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      t.bookingCode.toLowerCase().includes(q) ||
      t.origin.toLowerCase().includes(q) ||
      t.destination.toLowerCase().includes(q) ||
      t.customerName.toLowerCase().includes(q) ||
      (t.driverName || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex flex-wrap gap-2">
          {['all', 'live', 'pending', 'completed', 'cancelled'].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`btn-press px-4 py-2 rounded-xl text-xs font-bold capitalize ${
                filter === s
                  ? 'bg-brand-gradient text-white shadow-md shadow-brand'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code, route, driver..."
              className="h-10 pl-9 pr-3 w-56 input-friendly text-xs"
            />
          </div>
          <RippleButton
            onClick={() => setOpen(true)}
            className="btn-shine px-4 py-2.5 rounded-xl bg-[#0f172a] text-white text-xs font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" /> Dispatch Trip
          </RippleButton>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card overflow-hidden animate-fade-in-up stagger-1">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-4">Booking &amp; Route</th>
                <th className="px-5 py-4">Shipper / Driver</th>
                <th className="px-5 py-4">Customer Bill</th>
                <th className="px-5 py-4">Driver Payout</th>
                <th className="px-5 py-4">Trip Status</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={Truck}
                      title="No trips match this view"
                      description="Try another status filter or dispatch a new trip."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t._id} className="table-row-hover group">
                    <td className="px-5 py-4">
                      <p className="text-[11px] font-mono font-bold text-brand">{t.bookingCode}</p>
                      <p className="font-bold text-slate-900 flex items-center gap-1.5 mt-0.5">
                        {t.origin}{' '}
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />{' '}
                        {t.destination}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {t.distanceKm} km • {t.vehicleType} ({t.loadWeightTons}T)
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs space-y-1.5">
                      <p className="font-bold text-slate-800">{t.customerName}</p>
                      {t.status === 'completed' || t.status === 'cancelled' ? (
                        <p className="text-slate-500">Driver: {t.driverName}</p>
                      ) : (
                        <select
                          value={t.driverName || 'Pending Assignment'}
                          onChange={(e) => handleAssignDriver(t, e.target.value)}
                          className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-[11.5px] font-bold text-slate-800 focus:outline-none focus:border-[var(--brand)] cursor-pointer hover:border-brand-soft"
                          aria-label={`Assign driver for ${t.bookingCode}`}
                        >
                          <option value="Pending Assignment">Pending Assignment</option>
                          {drivers
                            .filter((d) => d.kycStatus === 'approved' && !d.isBlocked)
                            .map((d) => (
                              <option key={d._id} value={d.name}>
                                {d.name} ({d.vehiclePlate})
                              </option>
                            ))}
                        </select>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs space-y-1">
                      <p className="font-extrabold text-slate-900 tabular-nums">
                        {inr(t.totalPayable || t.fareAmount)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Fare {inr(t.fareAmount)} + GST {inr(t.gstAmount)}
                      </p>
                      {t.customerPaymentStatus === 'paid' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold">
                          <CheckCircle2 className="w-3 h-3" /> Paid ({t.customerPaymentMethod || 'Cash'})
                        </span>
                      ) : t.status !== 'cancelled' ? (
                        <button
                          onClick={() => handleCustomerPaid(t)}
                          className="btn-press inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold hover:bg-emerald-600 hover:text-white hover:border-emerald-600"
                        >
                          <CreditCard className="w-3 h-3" /> Mark Paid
                        </button>
                      ) : null}
                    </td>
                    <td className="px-5 py-4 text-xs space-y-1">
                      <p className="font-extrabold text-emerald-700 tabular-nums">
                        {inr(t.driverPayoutAmount)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        After {t.commissionRate || 2}% fee ({inr(t.commissionAmount)})
                      </p>
                      {t.driverPayoutStatus === 'paid' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold">
                          <CheckCircle2 className="w-3 h-3" /> Driver Paid
                        </span>
                      ) : t.driverName && t.driverName !== 'Pending Assignment' && t.status !== 'cancelled' ? (
                        <button
                          onClick={() => handlePayDriver(t)}
                          className="btn-press inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-soft text-brand border border-brand-soft text-[10px] font-extrabold hover-brand-gradient"
                        >
                          <Wallet className="w-3 h-3" /> Pay Driver
                        </button>
                      ) : (
                        <span className="text-[10.5px] text-slate-400">Assign driver first</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold capitalize border ${
                          t.status === 'live'
                            ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
                            : t.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : t.status === 'cancelled'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-orange-50 text-orange-700 border-orange-200'
                        }`}
                      >
                        {t.status === 'live' && <Radio className="w-3 h-3 animate-pulse" />}
                        {t.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {t.status === 'pending' && (
                          <button
                            onClick={() => updateStatus(t, 'live')}
                            className="btn-press px-3 py-1.5 rounded-xl bg-brand-soft text-brand hover-brand-gradient text-xs font-bold"
                          >
                            Go Live
                          </button>
                        )}
                        {(t.status === 'live' || t.status === 'pending') && (
                          <>
                            <button
                              onClick={() => updateStatus(t, 'completed')}
                              className="action-icon-btn bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                              title="Mark Completed"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => updateStatus(t, 'cancelled')}
                              className="action-icon-btn bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white"
                              title="Force-Cancel Trip"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create & Dispatch Trip">
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <input required placeholder="Origin City *" value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} className="h-10 px-3 input-friendly" />
            <input required placeholder="Destination City *" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} className="h-10 px-3 input-friendly" />
            <input required placeholder="Shipper Name *" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="h-10 px-3 input-friendly" />
            <input placeholder="Driver Name" value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} className="h-10 px-3 input-friendly" />
            <input required type="number" placeholder="Fare Amount (₹) *" value={form.fareAmount} onChange={(e) => setForm({ ...form, fareAmount: e.target.value })} className="h-10 px-3 input-friendly" />
            <select value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })} className="h-10 px-3 input-friendly">
              <option>14FT Open Body</option>
              <option>17FT Closed Truck</option>
              <option>20FT Container</option>
              <option>32FT Multi-Axle</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-press px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <RippleButton type="submit" className="btn-shine px-5 py-2 rounded-xl bg-brand-gradient text-white text-xs font-bold">Dispatch Now</RippleButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
