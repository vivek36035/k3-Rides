import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Plus,
  Truck,
  ArrowRight,
  CheckCircle2,
  Clock,
  Receipt,
  RefreshCw,
  MapPin,
  Package,
} from 'lucide-react';
import K3Logo from '../components/K3Logo';
import ThemeSwitcher from '../components/ThemeSwitcher';
import AnimatedNumber from '../components/AnimatedNumber';
import RippleButton from '../components/RippleButton';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import LocationAutocomplete from '../components/LocationAutocomplete';
import { api, getCustomerToken, setCustomerToken } from '../api/client';
import { useToast } from '../components/Toast';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const TRUCK_MAX_TONS = {
  '14FT Open Body': 9,
  '17FT Closed Truck': 12,
  '20FT Container': 18,
  '32FT Multi-Axle': 28,
};

export default function CustomerDashboardPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [weightWarning, setWeightWarning] = useState('');
  const [form, setForm] = useState({
    origin: '',
    destination: '',
    vehicleType: '20FT Container',
    loadWeightTons: '10',
    material: 'General Cargo',
  });

  async function load() {
    if (!getCustomerToken()) {
      navigate('/customer/login', { replace: true });
      return;
    }
    setLoading(true);
    try {
      const res = await api.customerDashboard();
      setData(res);
    } catch (err) {
      setCustomerToken(null);
      showToast(err.message || 'Please sign in again', 'error');
      navigate('/customer/login', { replace: true });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleBook(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const trip = await api.customerCreateTrip(form);
      showToast(`Load booked! ID: ${trip.bookingCode}`);
      setOpen(false);
      setForm({ origin: '', destination: '', vehicleType: '20FT Container', loadWeightTons: '10', material: 'General Cargo' });
      load();
    } catch (err) {
      showToast(err.message || 'Booking failed', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  function logout() {
    setCustomerToken(null);
    navigate('/customer/login');
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-violet-100 border-t-violet-600 animate-spin" />
      </div>
    );
  }

  const { customer, stats, trips } = data;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 glass-panel border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-[70px] flex items-center justify-between gap-3">
          <Link to="/">
            <K3Logo size="md" showWordmark />
          </Link>
          <div className="flex items-center gap-2.5">
            <ThemeSwitcher compact />
            <button
              onClick={load}
              className="btn-press p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-brand"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={logout}
              className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-600 hover:text-white"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-8 space-y-6">
        {/* Welcome Strip */}
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-bounce-in">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Welcome, {customer.name}
            </h1>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">
              {customer.company} • {customer.city} • {customer.phone}
            </p>
          </div>
          <RippleButton
            onClick={() => setOpen(true)}
            className="btn-shine px-5 py-3 rounded-2xl bg-brand-gradient shadow-brand text-white text-sm font-extrabold self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" /> Book New Load
          </RippleButton>
        </section>

        {/* KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="kpi-tile stat-card-drivers p-5 text-white">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">Total Bookings</p>
            <p className="text-4xl font-extrabold mt-2">
              <AnimatedNumber value={stats.totalBookings} />
            </p>
            <p className="text-xs text-white/80 mt-1">{stats.activeTrips} active</p>
          </div>
          <div className="kpi-tile stat-card-trips p-5 text-white">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">Delivered</p>
            <p className="text-4xl font-extrabold mt-2">
              <AnimatedNumber value={stats.completedTrips} />
            </p>
            <p className="text-xs text-white/80 mt-1">Completed trips</p>
          </div>
          <div className="kpi-tile stat-card-customers p-5 text-white">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">Total Paid</p>
            <p className="text-3xl font-extrabold mt-2">
              <AnimatedNumber value={stats.totalPaid} prefix="₹" />
            </p>
            <p className="text-xs text-white/80 mt-1">Incl. GST receipts</p>
          </div>
          <div className="kpi-tile stat-card-blocked p-5 text-white">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">Pending Bills</p>
            <p className="text-3xl font-extrabold mt-2">
              <AnimatedNumber value={stats.pendingBill} prefix="₹" />
            </p>
            <p className="text-xs text-white/80 mt-1">Pay online anytime</p>
          </div>
        </section>

        {/* My Bookings Table */}
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-brand" />
              <h2 className="text-base font-extrabold text-slate-900">My Bookings &amp; Invoices</h2>
            </div>
            <span className="text-xs font-semibold text-slate-500">{trips.length} trip(s)</span>
          </div>

          {trips.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="No bookings yet"
              description="Click 'Book New Load' to schedule your first truck with K3 Rides."
              action={
                <RippleButton
                  onClick={() => setOpen(true)}
                  className="btn-shine px-5 py-2.5 rounded-2xl bg-brand-gradient text-white text-xs font-extrabold"
                >
                  <Plus className="w-4 h-4" /> Book First Load
                </RippleButton>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Booking &amp; Route</th>
                    <th className="px-5 py-3.5">Truck / Driver</th>
                    <th className="px-5 py-3.5">Total Bill</th>
                    <th className="px-5 py-3.5">Payment</th>
                    <th className="px-5 py-3.5">Trip Status</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {trips.map((t) => (
                    <tr key={t._id} className="table-row-hover">
                      <td className="px-5 py-4">
                        <p className="text-[11px] font-mono font-bold text-brand">{t.bookingCode}</p>
                        <p className="font-bold text-slate-900 flex items-center gap-1.5">
                          {t.origin} <ArrowRight className="w-3.5 h-3.5 text-slate-400" /> {t.destination}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p className="font-bold text-slate-800">{t.vehicleType} ({t.loadWeightTons}T)</p>
                        <p className="text-slate-500">Driver: {t.driverName}</p>
                      </td>
                      <td className="px-5 py-4 text-sm font-extrabold text-slate-900 tabular-nums">
                        {inr(t.totalPayable || t.fareAmount)}
                      </td>
                      <td className="px-5 py-4">
                        {t.customerPaymentStatus === 'paid' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Paid
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                            <Clock className="w-3.5 h-3.5" /> Unpaid
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold capitalize">
                          {t.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          to={`/track?code=${encodeURIComponent(t.bookingCode)}`}
                          className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-soft text-brand hover-brand-gradient text-xs font-bold"
                        >
                          {t.customerPaymentStatus === 'paid' ? 'Track / Bill' : 'Track & Pay'}
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <Modal open={open} onClose={() => setOpen(false)} title="Book a New Load" subtitle={`Booking for ${customer.company} (${customer.phone})`}>
        <form onSubmit={handleBook} className="space-y-3.5">
          <div className="grid sm:grid-cols-2 gap-3">
            <LocationAutocomplete
              required
              placeholder="Pickup city, village, or PIN *"
              value={form.origin}
              onChange={(val) => setForm((prev) => ({ ...prev, origin: val }))}
              onSelectLocation={({ label, coords }) =>
                setForm((prev) => ({ ...prev, origin: label, originCoords: coords }))
              }
            />
            <LocationAutocomplete
              required
              placeholder="Drop city, village, or PIN *"
              value={form.destination}
              onChange={(val) => setForm((prev) => ({ ...prev, destination: val }))}
              onSelectLocation={({ label, coords }) =>
                setForm((prev) => ({ ...prev, destination: label, destinationCoords: coords }))
              }
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <select
              value={form.vehicleType}
              onChange={(e) => {
                const nextType = e.target.value;
                const max = TRUCK_MAX_TONS[nextType] || 28;
                const curr = Number(form.loadWeightTons || 1);
                if (curr > max) {
                  setWeightWarning(`Do not exceed max limit of ${max} Tons for ${nextType}.`);
                } else {
                  setWeightWarning('');
                }
                setForm({
                  ...form,
                  vehicleType: nextType,
                  loadWeightTons: curr > max ? String(max) : form.loadWeightTons,
                });
              }}
              className="h-11 px-3 input-friendly"
            >
              <option value="14FT Open Body">14FT Open Body (Max 9T)</option>
              <option value="17FT Closed Truck">17FT Closed Truck (Max 12T)</option>
              <option value="20FT Container">20FT Container (Max 18T)</option>
              <option value="32FT Multi-Axle">32FT Multi-Axle (Max 28T)</option>
            </select>
            <div>
              <input
                type="number"
                min="1"
                max={TRUCK_MAX_TONS[form.vehicleType] || 28}
                placeholder={`Tons (Max ${TRUCK_MAX_TONS[form.vehicleType] || 28}T)`}
                value={form.loadWeightTons}
                onChange={(e) => {
                  const max = TRUCK_MAX_TONS[form.vehicleType] || 28;
                  const val = e.target.value;
                  if (val === '') {
                    setWeightWarning('');
                    setForm({ ...form, loadWeightTons: '' });
                    return;
                  }
                  if (Number(val) > max) {
                    setWeightWarning(`Do not exceed max limit of ${max} Tons for ${form.vehicleType}.`);
                    setForm({ ...form, loadWeightTons: String(max) });
                  } else {
                    setWeightWarning('');
                    setForm({ ...form, loadWeightTons: val });
                  }
                }}
                className={`w-full h-11 px-3 input-friendly ${weightWarning ? '!border-rose-400 !ring-2 !ring-rose-200' : ''}`}
              />
              {weightWarning && (
                <p className="text-[11px] font-bold text-rose-600 mt-1">{weightWarning}</p>
              )}
            </div>
            <div className="relative">
              <Package className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input placeholder="Material" value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} className="w-full h-11 pl-9 pr-3 input-friendly" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-press px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <RippleButton type="submit" disabled={submitting} className="btn-shine px-5 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-extrabold">
              {submitting ? 'Booking...' : 'Confirm Load Booking'}
            </RippleButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
