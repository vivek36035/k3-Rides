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
  Smartphone,
  Banknote,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../api/client';
import Modal from '../../components/Modal';
import RippleButton from '../../components/RippleButton';
import EmptyState from '../../components/EmptyState';
import LocationAutocomplete from '../../components/LocationAutocomplete';
import { useToast } from '../../components/Toast';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const PAYOUT_METHODS = [
  {
    id: 'RAZORPAY',
    label: 'Pay Online via Razorpay',
    icon: Smartphone,
    desc: 'UPI (GPay / PhonePe), Bank Transfer, Cards & Net Banking',
  },
  {
    id: 'Cash on Delivery',
    label: 'Cash on Delivery',
    icon: Banknote,
    desc: 'Settle driver payout directly in cash / offline handover',
  },
];

export default function TripsPage() {
  const { showToast } = useToast();
  const [trips, setTrips] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [payTrip, setPayTrip] = useState(null);
  const [payMethod, setPayMethod] = useState('RAZORPAY');
  const [payConfig, setPayConfig] = useState({ configured: false, mode: null });
  const [paying, setPaying] = useState(false);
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

  useEffect(() => {
    api
      .getPaymentConfig()
      .then(setPayConfig)
      .catch(() => {});
  }, []);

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

  function handlePayDriver(t) {
    setPayTrip(t);
    setPayMethod('RAZORPAY');
  }

  async function confirmPayDriver() {
    if (!payTrip) return;
    setPaying(true);
    try {
      if (payMethod === 'Cash on Delivery') {
        const res = await api.payDriver(payTrip._id, 'Cash on Delivery');
        showToast(res.message || `Released Cash payout to ${payTrip.driverName}`);
        setPayTrip(null);
        load();
        return;
      }

      if (!window.Razorpay) {
        throw new Error('Razorpay Checkout script failed to load. Check your internet connection and refresh.');
      }

      const targetTrip = payTrip;
      const order = await api.createDriverRazorpayOrder(targetTrip._id);
      setPayTrip(null);

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'K3 Rides',
        description: order.description,
        order_id: order.orderId,
        notes: {
          bookingCode: order.bookingCode,
          driverName: order.driverName,
        },
        theme: {
          color: '#5b4bff',
        },
        handler: async function (response) {
          try {
            const verified = await api.verifyDriverRazorpayPayment({
              tripId: targetTrip._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            showToast(verified.message || `Released Razorpay payout to ${targetTrip.driverName}`);
            load();
          } catch (verifyErr) {
            showToast(verifyErr.message || 'Driver payout verification failed', 'error');
          }
        },
        modal: {
          confirm_close: false,
          escape: true,
          backdropclose: true,
          ondismiss: function () {
            setPaying(false);
            showToast('Payment window closed', 'info');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp) {
        showToast(resp?.error?.description || 'Razorpay payout failed', 'error');
      });
      rzp.open();
    } catch (err) {
      showToast(err.message || 'Driver payout failed', 'error');
    } finally {
      setPaying(false);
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
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold">
                            <CheckCircle2 className="w-3 h-3" /> Driver Paid
                          </span>
                          {t.driverPayoutMethod && (
                            <p className="text-[10px] text-slate-400 font-semibold">{t.driverPayoutMethod}</p>
                          )}
                        </div>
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
            <LocationAutocomplete
              required
              showIcon={false}
              inputClassName="h-10"
              placeholder="Origin city, village, or PIN *"
              value={form.origin}
              onChange={(val) => setForm((prev) => ({ ...prev, origin: val }))}
              onSelectLocation={({ label, coords }) =>
                setForm((prev) => ({ ...prev, origin: label, originCoords: coords }))
              }
            />
            <LocationAutocomplete
              required
              showIcon={false}
              inputClassName="h-10"
              placeholder="Destination city, village, or PIN *"
              value={form.destination}
              onChange={(val) => setForm((prev) => ({ ...prev, destination: val }))}
              onSelectLocation={({ label, coords }) =>
                setForm((prev) => ({ ...prev, destination: label, destinationCoords: coords }))
              }
            />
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
      <Modal
        open={Boolean(payTrip)}
        onClose={() => !paying && setPayTrip(null)}
        title={`Release Driver Payout • ${payTrip?.bookingCode || ''}`}
      >
        {payTrip && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-500">Driver</p>
                <p className="text-sm font-extrabold text-slate-900">{payTrip.driverName}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  After {payTrip.commissionRate || 2}% K3 fee ({inr(payTrip.commissionAmount)})
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-bold text-slate-500">Net Payout</p>
                <p className="text-xl font-extrabold text-emerald-700 tabular-nums">
                  {inr(payTrip.driverPayoutAmount)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Choose Payout Method
              </p>
              {PAYOUT_METHODS.map((m) => {
                const Icon = m.icon;
                const active = payMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPayMethod(m.id)}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-xl border text-left transition ${
                      active
                        ? 'border-brand bg-brand-soft/60 ring-2 ring-brand/15'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        active ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-slate-900">{m.label}</p>
                      <p className="text-xs text-slate-500">{m.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {!payConfig.configured && payMethod === 'RAZORPAY' && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold">Razorpay API Keys Not Configured</p>
                  <p className="mt-0.5">
                    Add <code className="font-mono font-bold">RAZORPAY_KEY_ID</code> and{' '}
                    <code className="font-mono font-bold">RAZORPAY_KEY_SECRET</code> in{' '}
                    <code className="font-mono font-bold">server/.env</code> or choose Cash on Delivery.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                {payConfig.configured && payMethod === 'RAZORPAY'
                  ? `Razorpay ${payConfig.mode === 'live' ? 'Live' : 'Test'} Mode`
                  : 'Logs directly to Wallet & Ledger'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={paying}
                  onClick={() => setPayTrip(null)}
                  className="btn-press px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  Cancel
                </button>
                <RippleButton
                  type="button"
                  disabled={paying}
                  onClick={confirmPayDriver}
                  className="btn-shine px-5 py-2 rounded-xl bg-brand-gradient text-white text-xs font-bold disabled:opacity-60"
                >
                  {paying ? 'Processing...' : `Pay ${inr(payTrip.driverPayoutAmount)}`}
                </RippleButton>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
