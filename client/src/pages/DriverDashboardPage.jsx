import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LogOut,
  ShieldCheck,
  Truck,
  Wallet,
  Clock,
  CheckCircle2,
  MapPin,
  ArrowRight,
  Radio,
  RefreshCw,
  Sparkles,
  Lock,
} from 'lucide-react';
import K3Logo from '../components/K3Logo';
import ThemeSwitcher from '../components/ThemeSwitcher';
import AnimatedNumber from '../components/AnimatedNumber';
import EmptyState from '../components/EmptyState';
import { api, getDriverToken, setDriverToken } from '../api/client';
import { useToast } from '../components/Toast';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function DriverDashboardPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locationInput, setLocationInput] = useState('');

  async function load() {
    if (!getDriverToken()) {
      navigate('/driver/login', { replace: true });
      return;
    }
    setLoading(true);
    try {
      const res = await api.driverDashboard();
      setData(res);
      setLocationInput(res.driver?.currentLocation || '');
    } catch (err) {
      setDriverToken(null);
      showToast(err.message || 'Please sign in again', 'error');
      navigate('/driver/login', { replace: true });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleGps() {
    try {
      const next = !data.driver.gpsLive;
      const payload = { gpsLive: next, currentLocation: locationInput };

      if (next && navigator.geolocation) {
        await new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              payload.lat = pos.coords.latitude;
              payload.lng = pos.coords.longitude;
              resolve();
            },
            () => resolve(),
            { timeout: 3500 }
          );
        });
      }

      const updated = await api.driverUpdateGps(payload);
      setData((prev) => ({ ...prev, driver: updated }));
      showToast(
        next
          ? payload.lat
            ? 'Live GPS started with real coordinates!'
            : 'Live GPS started!'
          : 'Live GPS paused'
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function updateLocation(e) {
    e.preventDefault();
    try {
      const updated = await api.driverUpdateGps({ currentLocation: locationInput });
      setData((prev) => ({ ...prev, driver: updated }));
      showToast('Current highway location updated');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function changeTripStatus(trip, status) {
    try {
      await api.driverUpdateTripStatus(trip._id, status);
      showToast(`Trip ${trip.bookingCode} marked ${status.toUpperCase()}`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function acceptLoad(loadTrip) {
    try {
      const res = await api.driverAcceptTrip(loadTrip._id);
      showToast(res.message || `Accepted load ${loadTrip.bookingCode}!`);
      load();
    } catch (err) {
      showToast(err.message || 'Could not accept load', 'error');
    }
  }

  function logout() {
    setDriverToken(null);
    navigate('/driver/login');
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-violet-100 border-t-violet-600 animate-spin" />
      </div>
    );
  }

  const { driver, stats, trips, availableLoads = [] } = data;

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
        {/* Driver Profile & GPS Strip */}
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 animate-bounce-in">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-slate-900">{driver.name}</h1>
              <span
                className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-extrabold capitalize border ${
                  driver.kycStatus === 'approved'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : driver.kycStatus === 'rejected'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                KYC {driver.kycStatus}
              </span>
            </div>
            <p className="text-xs font-semibold text-slate-500">
              {driver.vehiclePlate} • {driver.vehicleType} • {driver.phone}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <form onSubmit={updateLocation} className="flex items-center gap-2">
              <div className="relative flex-1">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  placeholder="Current location..."
                  className="h-10 pl-9 pr-3 w-full sm:w-52 input-friendly text-xs"
                />
              </div>
              <button type="submit" className="btn-press px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700">
                Save
              </button>
            </form>
            <button
              onClick={toggleGps}
              className={`btn-press inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-extrabold border ${
                driver.gpsLive
                  ? 'bg-emerald-500 text-white border-emerald-400 shadow-lg shadow-emerald-600/20'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {driver.gpsLive ? <span className="pulse-dot text-white" /> : <Radio className="w-4 h-4" />}
              {driver.gpsLive ? 'GPS Live' : 'Go GPS Live'}
            </button>
          </div>
        </section>

        {/* Earnings KPIs */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="kpi-tile stat-card-drivers p-5 text-white">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">Total Trips</p>
            <p className="text-4xl font-extrabold mt-2">
              <AnimatedNumber value={stats.totalTrips} />
            </p>
            <p className="text-xs text-white/80 mt-1">{stats.activeTrips} active</p>
          </div>
          <div className="kpi-tile stat-card-trips p-5 text-white">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">Completed</p>
            <p className="text-4xl font-extrabold mt-2">
              <AnimatedNumber value={stats.completedTrips} />
            </p>
            <p className="text-xs text-white/80 mt-1">Delivered loads</p>
          </div>
          <div className="kpi-tile stat-card-customers p-5 text-white">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">Total Paid Earnings</p>
            <p className="text-3xl font-extrabold mt-2">
              <AnimatedNumber value={stats.totalPaidEarnings} prefix="₹" />
            </p>
            <p className="text-xs text-white/80 mt-1">Released to you</p>
          </div>
          <div className="kpi-tile stat-card-blocked p-5 text-white">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">Pending Payout</p>
            <p className="text-3xl font-extrabold mt-2">
              <AnimatedNumber value={stats.pendingPayout} prefix="₹" />
            </p>
            <p className="text-xs text-white/80 mt-1">K3 fees deducted: {inr(stats.totalCommissionDeducted)}</p>
          </div>
        </section>

        {/* Available Loads to Accept (Verified Drivers) */}
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden animate-fade-in-up">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-[#f8f7ff] to-white">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-brand-gradient text-white flex items-center justify-center shadow-sm">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Available Loads</h2>
                <p className="text-[11.5px] text-slate-500">
                  Accept open customer bookings directly — first verified driver gets the trip
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-brand-soft text-brand text-xs font-extrabold">
              {availableLoads.length} open
            </span>
          </div>

          {driver.kycStatus !== 'approved' ? (
            <div className="p-6 flex items-center gap-3 text-sm text-amber-900 bg-amber-50/70">
              <Lock className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <p className="font-bold">KYC Verification Required to Accept Loads</p>
                <p className="text-xs text-amber-800/85 mt-0.5">
                  Your documents are currently <strong>{driver.kycStatus}</strong>. Once Admin approves your Aadhaar, DL &amp; RC, you can accept open loads with one click.
                </p>
              </div>
            </div>
          ) : availableLoads.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No unassigned open loads right now. Check back shortly or refresh!
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4 p-5">
              {availableLoads.map((loadItem) => (
                <div
                  key={loadItem._id}
                  className="card-interactive p-5 flex flex-col justify-between gap-4 border-brand-soft"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-extrabold text-brand">
                        {loadItem.bookingCode}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-extrabold">
                        {loadItem.distanceKm} km
                      </span>
                    </div>
                    <p className="text-base font-extrabold text-slate-900 flex items-center gap-1.5 mt-1.5">
                      {loadItem.origin}
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                      {loadItem.destination}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {loadItem.vehicleType} • {loadItem.loadWeightTons}T • {loadItem.material}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-3">
                    <div>
                      <span className="text-[10.5px] font-bold uppercase text-slate-400">Your Net Earnings</span>
                      <p className="text-xl font-extrabold text-emerald-700 tabular-nums">
                        {inr(loadItem.driverPayoutAmount)}
                      </p>
                    </div>
                    <button
                      onClick={() => acceptLoad(loadItem)}
                      className="btn-press btn-shine px-4 py-2.5 rounded-2xl bg-brand-gradient shadow-brand text-white text-xs font-extrabold"
                    >
                      Accept Load →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Assigned Trips & Payouts */}
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="w-5 h-5 text-brand" />
              <h2 className="text-base font-extrabold text-slate-900">My Assigned Trips &amp; Payouts</h2>
            </div>
            <span className="text-xs font-semibold text-slate-500">{trips.length} trip(s)</span>
          </div>

          {trips.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="No trips assigned yet"
              description="Once Admin assigns a verified load to you, it will appear here with your net payout."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Route</th>
                    <th className="px-5 py-3.5">Shipper</th>
                    <th className="px-5 py-3.5">Trip Fare / Fee</th>
                    <th className="px-5 py-3.5">Your Net Pay</th>
                    <th className="px-5 py-3.5">Payout Status</th>
                    <th className="px-5 py-3.5 text-right">Trip Action</th>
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
                        <p className="font-bold text-slate-800">{t.customerName}</p>
                        <p className="text-slate-500">{t.loadWeightTons}T • {t.material}</p>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p className="font-bold text-slate-800">{inr(t.fareAmount)}</p>
                        <p className="text-slate-500">K3 fee: -{inr(t.commissionAmount)}</p>
                      </td>
                      <td className="px-5 py-4 text-sm font-extrabold text-emerald-700 tabular-nums">
                        {inr(t.driverPayoutAmount)}
                      </td>
                      <td className="px-5 py-4">
                        {t.driverPayoutStatus === 'paid' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Paid
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                            <Clock className="w-3.5 h-3.5" /> Pending
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {t.status === 'pending' && (
                          <button
                            onClick={() => changeTripStatus(t, 'live')}
                            className="btn-press px-3 py-1.5 rounded-xl bg-brand-gradient text-white text-xs font-bold"
                          >
                            Start Trip
                          </button>
                        )}
                        {t.status === 'live' && (
                          <button
                            onClick={() => changeTripStatus(t, 'completed')}
                            className="btn-press px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                          >
                            Mark Delivered
                          </button>
                        )}
                        {(t.status === 'completed' || t.status === 'cancelled') && (
                          <span className="text-xs font-bold capitalize text-slate-500">{t.status}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
