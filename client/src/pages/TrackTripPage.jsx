import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Search,
  MapPin,
  Truck,
  Phone,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Radio,
  Package,
  Star,
  XCircle,
  Navigation,
  Receipt,
  CreditCard,
  Printer,
  Smartphone,
  Landmark,
  Banknote,
} from 'lucide-react';
import K3Logo from '../components/K3Logo';
import ThemeSwitcher from '../components/ThemeSwitcher';
import RippleButton from '../components/RippleButton';
import Modal from '../components/Modal';
import LiveRouteMap from '../components/LiveRouteMap';
import { useToast } from '../components/Toast';
import { api, getCustomerToken } from '../api/client';

const steps = [
  { key: 'booked', label: 'Booking Confirmed', icon: CheckCircle2 },
  { key: 'assigned', label: 'Waiting for Pickup', icon: ShieldCheck },
  { key: 'live', label: 'In Transit (Live)', icon: Radio },
  { key: 'completed', label: 'Delivered', icon: Package },
];

const PAYMENT_METHODS = [
  {
    id: 'RAZORPAY',
    label: 'Pay Online via Razorpay',
    icon: Smartphone,
    desc: 'UPI (GPay / PhonePe), Cards, Net Banking & Wallets',
  },
  {
    id: 'Cash on Delivery',
    label: 'Cash on Delivery',
    icon: Banknote,
    desc: 'Pay driver upon cargo delivery',
  },
];

function getStepIndex(trip) {
  if (!trip) return -1;
  if (trip.status === 'completed') return 3;
  if (trip.status === 'live') return 2;
  if (trip.driverName && trip.driverName !== 'Pending Assignment') return 1;
  return 0;
}

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function TrackTripPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || '';
  const [codeInput, setCodeInput] = useState(initialCode);
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [payOpen, setPayOpen] = useState(false);
  const [payMethod, setPayMethod] = useState('RAZORPAY');
  const [payConfig, setPayConfig] = useState({ configured: false, mode: null });
  const [paying, setPaying] = useState(false);

  async function lookupTrip(targetCode) {
    const clean = String(targetCode || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.trackTrip(clean);
      setTrip(res);
      setSearchParams({ code: clean });
    } catch (err) {
      setTrip(null);
      setError(err.message || 'Booking not found');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialCode) lookupTrip(initialCode);
    api
      .getPaymentConfig()
      .then(setPayConfig)
      .catch(() => {});
  }, []);

  // Poll live trip coordinates/status every 8s when active
  useEffect(() => {
    if (!trip?.bookingCode || trip.status === 'completed' || trip.status === 'cancelled') return;
    const id = setInterval(() => {
      api
        .trackTrip(trip.bookingCode)
        .then((fresh) => setTrip(fresh))
        .catch(() => {});
    }, 8000);
    return () => clearInterval(id);
  }, [trip?.bookingCode, trip?.status]);

  function handleSubmit(e) {
    e.preventDefault();
    lookupTrip(codeInput);
  }

  async function handlePay() {
    if (!trip) return;
    setPaying(true);
    try {
      if (payMethod === 'Cash on Delivery') {
        const res = await api.payTripPublic(trip.bookingCode, 'Cash on Delivery');
        setTrip((prev) => ({ ...prev, ...res.trip }));
        setPayOpen(false);
        showToast(res.message || 'Cash on Delivery confirmed!');
        return;
      }

      // Real Razorpay Checkout Flow
      if (!window.Razorpay) {
        throw new Error('Razorpay Checkout script failed to load. Check your internet connection and refresh.');
      }

      const order = await api.createRazorpayOrder(trip.bookingCode);
      setPayOpen(false);

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'K3 Rides',
        description: order.description,
        order_id: order.orderId,
        prefill: {
          name: order.customerName,
          contact: order.customerPhone,
        },
        notes: {
          bookingCode: order.bookingCode,
        },
        theme: {
          color: '#5b4bff',
        },
        handler: async function (response) {
          try {
            const verified = await api.verifyRazorpayPayment({
              bookingCode: trip.bookingCode,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setTrip((prev) => ({ ...prev, ...verified.trip }));
            showToast(verified.message || 'Online payment verified!');
          } catch (verifyErr) {
            showToast(verifyErr.message || 'Payment verification failed', 'error');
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
        showToast(resp?.error?.description || 'Online payment failed', 'error');
      });
      rzp.open();
    } catch (err) {
      showToast(err.message || 'Payment failed', 'error');
    } finally {
      setPaying(false);
    }
  }

  const activeIdx = getStepIndex(trip);
  const isCancelled = trip?.status === 'cancelled';
  const isPaid = trip?.customerPaymentStatus === 'paid';

  function handleBack() {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(getCustomerToken() ? '/customer/dashboard' : '/');
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header (hidden on print) */}
      <header className="sticky top-0 z-30 glass-panel border-b border-slate-200/70 print:hidden">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-[70px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="btn-press inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-brand hover:border-brand-soft"
              aria-label="Go back"
              title="Go Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <Link to="/" className="hover:scale-[1.03] transition-transform">
              <K3Logo size="md" showWordmark />
            </Link>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeSwitcher compact />
            <button
              type="button"
              onClick={handleBack}
              className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:text-brand hover:border-brand-soft"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> {getCustomerToken() ? 'Back to Dashboard' : 'Back'}
            </button>
            <Link
              to="/"
              className="hidden sm:inline-flex btn-press items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
            >
              Home
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-5 sm:px-8 py-10 space-y-6">
        <div className="print:hidden -mt-4 -mb-2">
          <button
            type="button"
            onClick={handleBack}
            className="btn-press inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-600 hover:text-brand transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {getCustomerToken() ? 'Back to My Bookings' : 'Back to Previous Page'}
          </button>
        </div>
        {/* Search Hero */}
        <div className="text-center space-y-3 animate-fade-in-up print:hidden">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-brand-soft text-brand text-xs font-extrabold">
            <Navigation className="w-3.5 h-3.5" />
            Live Tracking &amp; Bill Payment
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Track Trip, View Bill &amp; Pay Online
          </h1>
          <p className="text-sm text-slate-600 max-w-xl mx-auto">
            Enter your Booking ID to see live route status, driver details, itemized GST invoice, and payment options.
          </p>

          <form onSubmit={handleSubmit} className="max-w-xl mx-auto pt-3 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="Enter Booking ID (e.g. K3-LD-2026-1041)"
                className="w-full h-12 pl-11 pr-4 input-friendly font-mono font-bold text-sm"
              />
            </div>
            <RippleButton
              type="submit"
              disabled={loading}
              className="btn-shine h-12 px-6 rounded-2xl bg-brand-gradient shadow-brand text-white text-sm font-extrabold"
            >
              {loading ? 'Searching...' : 'Track Now'}
              <ArrowRight className="w-4 h-4" />
            </RippleButton>
          </form>

          <div className="pt-1 flex items-center justify-center gap-2 text-xs text-slate-500">
            <span>Try sample booking:</span>
            <button
              type="button"
              onClick={() => {
                setCodeInput('K3-LD-2026-1041');
                lookupTrip('K3-LD-2026-1041');
              }}
              className="btn-press px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-mono font-bold text-brand hover:border-brand-soft"
            >
              K3-LD-2026-1041
            </button>
          </div>
        </div>

        {error && (
          <div className="p-5 rounded-3xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-bold text-center animate-bounce-in">
            {error}
          </div>
        )}

        {loading && (
          <div className="space-y-4">
            <div className="h-36 rounded-3xl skeleton-shimmer" />
            <div className="h-44 rounded-3xl skeleton-shimmer" />
          </div>
        )}

        {trip && !loading && (
          <div className="space-y-5 animate-bounce-in">
            {/* Route & Status Card (hidden when printing invoice) */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6 sm:p-8 print:hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
                <div>
                  <span className="text-xs font-mono font-extrabold text-brand">{trip.bookingCode}</span>
                  <h2 className="text-2xl font-extrabold text-slate-900 flex flex-wrap items-center gap-2 mt-1">
                    {trip.origin}
                    <ArrowRight className="w-5 h-5 text-slate-400" />
                    {trip.destination}
                  </h2>
                </div>
                <span
                  className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wide border self-start sm:self-auto ${
                    trip.status === 'live'
                      ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
                      : trip.status === 'completed'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : trip.status === 'cancelled'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-orange-50 text-orange-700 border-orange-200'
                  }`}
                >
                  {trip.status === 'live' && <span className="pulse-dot text-cyan-500" />}
                  {trip.status === 'pending' && trip.driverName && trip.driverName !== 'Pending Assignment'
                    ? 'Waiting for Pickup'
                    : trip.status}
                </span>
              </div>

              {isCancelled ? (
                <div className="mt-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-3 text-sm font-bold">
                  <XCircle className="w-5 h-5 shrink-0" />
                  This booking has been cancelled by operations. Contact support for assistance.
                </div>
              ) : (
                <div className="mt-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {steps.map((step, i) => {
                    const Icon = step.icon;
                    const done = i <= activeIdx;
                    const current = i === activeIdx;
                    return (
                      <div
                        key={step.key}
                        className={`p-3.5 rounded-2xl border text-center transition-all ${
                          current
                            ? 'bg-brand-soft border-brand-soft shadow-sm'
                            : done
                            ? 'bg-emerald-50 border-emerald-200'
                            : 'bg-slate-50 border-slate-200 opacity-60'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-xl mx-auto flex items-center justify-center mb-2 ${
                            current
                              ? 'bg-brand-gradient text-white shadow-brand'
                              : done
                              ? 'bg-emerald-500 text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          <Icon className={`w-5 h-5 ${current && step.key === 'live' ? 'animate-pulse' : ''}`} />
                        </div>
                        <p className="text-xs font-extrabold text-slate-900">{step.label}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Pickup / Delivery OTP Card for Customer */}
              {!isCancelled && ((trip.status === 'pending' && trip.pickupOtp) || (trip.status === 'live' && trip.dropOtp)) && (
                <div
                  className={`mt-5 p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    trip.status === 'pending'
                      ? 'bg-amber-50/90 border-amber-200 text-amber-950'
                      : 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        trip.status === 'pending' ? 'text-amber-600' : 'text-emerald-600'
                      }`}
                    />
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider">
                        {trip.status === 'pending' ? 'Pickup Verification OTP' : 'Delivery / Drop Verification OTP'}
                      </p>
                      <p className="text-xs opacity-80 mt-0.5">
                        {trip.status === 'pending'
                          ? 'Share this 4-digit OTP with your driver when they arrive to pick up the load.'
                          : 'Share this 4-digit OTP with your driver only after cargo is safely delivered.'}
                      </p>
                    </div>
                  </div>
                  <div className="px-4 py-2 rounded-xl bg-white border border-slate-200/80 shadow-sm text-center shrink-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">4-Digit OTP</p>
                    <p className="text-2xl font-mono font-extrabold tracking-[0.25em] text-slate-900">
                      {trip.status === 'pending' ? trip.pickupOtp : trip.dropOtp}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-3 gap-3 mt-6 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400">Shipper</span>
                  <p className="font-bold text-slate-900 mt-0.5 truncate">{trip.customerName}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400">Truck &amp; Load</span>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {trip.vehicleType} • {trip.loadWeightTons}T
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400">Distance / Material</span>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {trip.distanceKm} km • {trip.material}
                  </p>
                </div>
              </div>
            </div>

            {/* Swiggy-Style Interactive Live Highway Map */}
            {!isCancelled && <LiveRouteMap trip={trip} />}

            {/* Itemized Bill & Payment Card (prints ONLY this clean invoice!) */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6 sm:p-8 print:shadow-none print:border-slate-300 print:rounded-xl">
              {/* Print-only Official Invoice Header */}
              <div className="hidden print:block border-b border-slate-300 pb-4 mb-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-900">K3 Transport Co. — K3 Rides</h1>
                    <p className="text-xs text-slate-500">Tax Invoice &amp; Freight Bill Receipt</p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-bold text-slate-900">Invoice: {trip.bookingCode}</p>
                    <p className="text-slate-500">
                      Date: {new Date(trip.createdAt || Date.now()).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-4 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div>
                    <span className="text-slate-500">Billed To (Shipper):</span>
                    <p className="font-bold text-slate-900">{trip.customerName}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Route:</span>
                    <p className="font-bold text-slate-900">
                      {trip.origin} → {trip.destination} ({trip.distanceKm} km)
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Vehicle &amp; Load:</span>
                    <p className="font-bold text-slate-900">
                      {trip.vehicleType} • {trip.loadWeightTons} Tons ({trip.material})
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Assigned Driver:</span>
                    <p className="font-bold text-slate-900">{trip.driverName || 'Pending Assignment'}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-2xl bg-brand-soft text-brand flex items-center justify-center">
                    <Receipt className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">Trip Invoice &amp; Bill Breakdown</h3>
                    <p className="text-xs text-slate-500">Transparent charges • No hidden fees</p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase border self-start sm:self-auto ${
                    isPaid
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {isPaid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                  {isPaid ? `Paid (${trip.customerPaymentMethod})` : 'Payment Pending'}
                </span>
              </div>

              <div className="space-y-2.5 text-sm border-t border-b border-slate-100 py-4">
                <div className="flex justify-between text-slate-600">
                  <span>Base Route Fare ({trip.distanceKm} km)</span>
                  <strong className="text-slate-900 tabular-nums">{inr(trip.baseDistanceCharge)}</strong>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Load Weight Handling ({trip.loadWeightTons} Tons × ₹320)</span>
                  <strong className="text-slate-900 tabular-nums">{inr(trip.weightCharge)}</strong>
                </div>
                <div className="flex justify-between text-slate-700 pt-2 border-t border-dashed border-slate-200">
                  <span className="font-semibold">Freight Subtotal</span>
                  <strong className="text-slate-900 tabular-nums">{inr(trip.fareAmount)}</strong>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Goods Transport GST ({trip.gstRate || 5}%)</span>
                  <strong className="text-slate-900 tabular-nums">{inr(trip.gstAmount)}</strong>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Total Payable Amount
                  </span>
                  <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
                    {inr(trip.totalPayable)}
                  </p>
                  {isPaid && trip.paymentRef && (
                    <p className="text-[11px] text-emerald-700 font-mono font-bold mt-0.5">
                      Receipt Ref: {trip.paymentRef}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="btn-press inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold"
                  >
                    <Printer className="w-4 h-4" />
                    Print Bill
                  </button>

                  {!isPaid && !isCancelled && (
                    <RippleButton
                      onClick={() => setPayOpen(true)}
                      className="btn-shine px-6 py-3 rounded-2xl bg-brand-gradient shadow-brand text-white text-sm font-extrabold"
                    >
                      <CreditCard className="w-4 h-4" />
                      Pay {inr(trip.totalPayable)} Now
                    </RippleButton>
                  )}
                </div>
              </div>
            </div>

            {/* Assigned Driver Card (hidden when printing invoice) */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6 print:hidden">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2 mb-4">
                <Truck className="w-4 h-4 text-brand" />
                Assigned Driver &amp; Live Location
              </h3>

              {trip.driver ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-lg font-extrabold text-slate-900">{trip.driver.name}</p>
                      {trip.driver.verified && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                          <ShieldCheck className="w-3.5 h-3.5" /> KYC Verified
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {trip.driver.rating}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-600">
                      Vehicle Plate:{' '}
                      <strong className="font-mono text-slate-900">{trip.driver.vehiclePlate}</strong> (
                      {trip.driver.vehicleType})
                    </p>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-brand" />
                      {trip.driver.currentLocation}
                      {trip.driver.gpsLive && (
                        <span className="ml-1 inline-flex items-center gap-1 text-emerald-600 font-bold">
                          <span className="pulse-dot text-emerald-500" /> GPS Live
                        </span>
                      )}
                    </p>
                  </div>

                  <a
                    href={`tel:${trip.driver.phone}`}
                    className="btn-press btn-shine inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-sm font-extrabold shadow-lg self-start sm:self-auto print:hidden"
                  >
                    <Phone className="w-4 h-4" />
                    Call {trip.driver.phone}
                  </a>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-3 text-sm">
                  <Clock className="w-5 h-5 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-bold">Waiting for Driver Assignment</p>
                    <p className="text-xs text-amber-800/85 mt-0.5">
                      Our dispatch team is matching your load with a verified driver. Refresh this page shortly for live driver details.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Pay Bill Modal */}
      <Modal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title={`Pay Trip Bill — ${trip?.bookingCode || ''}`}
        subtitle={
          payConfig.configured
            ? `Razorpay ${payConfig.mode === 'live' ? 'Live' : 'Test'} Gateway Connected • Secured with HMAC verification`
            : 'Choose online payment (Razorpay) or Cash on Delivery'
        }
      >
        {trip && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-brand-soft border border-brand-soft flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">Total Amount Due (incl. GST)</span>
              <span className="text-2xl font-extrabold text-brand tabular-nums">{inr(trip.totalPayable)}</span>
            </div>

            {!payConfig.configured && payMethod === 'RAZORPAY' && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                <p className="font-extrabold">Razorpay API Keys Not Added Yet</p>
                <p>
                  Add <code className="font-mono font-bold">RAZORPAY_KEY_ID</code> and{' '}
                  <code className="font-mono font-bold">RAZORPAY_KEY_SECRET</code> from{' '}
                  <a
                    href="https://dashboard.razorpay.com/app/keys"
                    target="_blank"
                    rel="noreferrer"
                    className="underline font-bold"
                  >
                    dashboard.razorpay.com/app/keys
                  </a>{' '}
                  into <code className="font-mono font-bold">server/.env</code> to launch the live checkout popup — or select <strong>Cash on Delivery</strong> below.
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              {PAYMENT_METHODS.map((m) => {
                const Icon = m.icon;
                const active = payMethod === m.id;
                return (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => setPayMethod(m.id)}
                    className={`w-full p-3.5 rounded-2xl border-2 flex items-center gap-3.5 text-left transition-all active:scale-[0.98] ${
                      active
                        ? 'border-[var(--brand)] bg-brand-soft'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        active ? 'bg-brand-gradient text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="flex-1">
                      <p className="text-sm font-extrabold text-slate-900">{m.label}</p>
                      <p className="text-xs text-slate-500">{m.desc}</p>
                    </div>
                    {active && <CheckCircle2 className="w-5 h-5 text-brand shrink-0" />}
                  </button>
                );
              })}
            </div>

            <RippleButton
              onClick={handlePay}
              disabled={paying}
              className="btn-shine w-full h-12 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-sm font-extrabold shadow-lg"
            >
              {paying ? 'Processing Payment...' : `Confirm & Pay ${inr(trip.totalPayable)}`}
            </RippleButton>
          </div>
        )}
      </Modal>
    </div>
  );
}
