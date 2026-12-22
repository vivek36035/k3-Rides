import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Percent,
  Wallet,
  CreditCard,
  ShieldCheck,
  Users,
  Truck,
  ArrowRight,
  ExternalLink,
  RefreshCw,
  Ban,
  ArrowUpRight,
  Sparkles,
  Radio,
  MapPin,
} from 'lucide-react';
import { api } from '../../api/client';
import AnimatedNumber from '../../components/AnimatedNumber';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  async function loadDashboard(isManual = false) {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await api.dashboard();
      setData(res);
      if (isManual) showToast('Dashboard synced with live database');
    } catch (err) {
      setError(err.message || 'Failed to fetch dashboard data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 rounded-3xl skeleton-shimmer" />
        <div className="h-64 rounded-3xl skeleton-shimmer" />
        <div className="h-60 rounded-3xl skeleton-shimmer" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-3xl border border-rose-200 p-10 text-center shadow-sm animate-bounce-in">
        <p className="text-rose-700 font-bold">{error}</p>
        <button
          onClick={() => loadDashboard(true)}
          className="mt-4 btn-press btn-shine inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-brand-gradient text-white text-sm font-bold shadow-brand"
        >
          <RefreshCw className="w-4 h-4" />
          Retry Live Sync
        </button>
      </div>
    );
  }

  const stats = data?.stats || {};
  const ledger = data?.ledger || {};
  const pendingDrivers = stats.pendingDrivers ?? 0;
  const recentTrips = data?.recentTrips || [];

  const totalRevenuePool = Math.max(
    1,
    Number(ledger.feesCollected || 0) +
      Number(ledger.subscriptionRevenue || 0) +
      Number(ledger.pendingDues || 0)
  );
  const feePct = Math.round((Number(ledger.feesCollected || 0) / totalRevenuePool) * 100);
  const subPct = Math.round((Number(ledger.subscriptionRevenue || 0) / totalRevenuePool) * 100);
  const duePct = Math.max(2, 100 - feePct - subPct);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-6">
      {/* Vibrant Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/95 rounded-3xl border border-brand-soft px-6 py-4 shadow-sm animate-bounce-in">
        <div className="flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-2xl bg-brand-gradient text-white flex items-center justify-center shadow-brand animate-float-slow">
            <Sparkles className="w-5 h-5" />
          </span>
          <div>
            <p className="text-[15.5px] font-extrabold text-slate-900">
              {greeting}, {user?.name || 'Admin'}
            </p>
            <p className="text-[12.5px] text-slate-500">
              Everything is live &amp; synced. Try switching theme colors in the top bar anytime!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Link
            to="/admin/trips"
            className="btn-press btn-shine inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-brand-gradient text-white text-xs font-extrabold shadow-brand"
          >
            <Truck className="w-3.5 h-3.5" />
            Dispatch Trip
          </Link>
          <button
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="btn-press inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white border border-slate-200 hover:border-brand-soft hover:text-brand text-xs font-bold text-slate-700 shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-brand' : ''}`} />
            {refreshing ? 'Syncing...' : 'Sync'}
          </button>
        </div>
      </div>

      {/* Card 1: System Performance & Governance */}
      <section className="bg-white/95 rounded-3xl border border-slate-200/75 shadow-sm p-6 sm:p-7 animate-fade-in-up stagger-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-[20px] font-extrabold tracking-tight text-slate-900">
              System Performance &amp; Governance
            </h2>
            <p className="text-[13.5px] text-slate-500 mt-0.5">
              Tap any colorful card to jump straight to that management console.
            </p>
          </div>
          <span className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[12.5px] font-bold self-start sm:self-auto shrink-0 shadow-sm">
            <span className="pulse-dot text-emerald-500" />
            {data?.systemStatus || 'System Live & Operational'}
          </span>
        </div>

        {/* 4 Vibrant Animated KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Link
            to="/admin/driver-kyc"
            className="group kpi-tile stat-card-drivers p-5 text-white flex flex-col justify-between min-h-[160px] animate-bounce-in stagger-1"
          >
            <ShieldCheck className="w-24 h-24 absolute -right-5 -bottom-5 text-white/15 group-hover:scale-125 group-hover:rotate-12 transition-transform duration-500" />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-white/90">
                Total Drivers
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 text-white text-[10px] font-extrabold uppercase">
                {pendingDrivers} Pending
              </span>
            </div>
            <div className="relative z-10 text-[42px] font-extrabold leading-none my-2 tracking-tight drop-shadow-sm">
              <AnimatedNumber value={stats.totalDrivers ?? 0} />
            </div>
            <div className="relative z-10 flex items-center justify-between text-[12.5px] font-semibold text-white/90">
              <span>{stats.liveGpsDrivers ?? 0} Live GPS Sharing</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </div>
          </Link>

          <Link
            to="/admin/customers"
            className="group kpi-tile stat-card-customers p-5 text-white flex flex-col justify-between min-h-[160px] animate-bounce-in stagger-2"
          >
            <Users className="w-24 h-24 absolute -right-5 -bottom-5 text-white/15 group-hover:scale-125 group-hover:-rotate-12 transition-transform duration-500" />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-white/90">
                Active Customers
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 text-white text-[10px] font-extrabold uppercase">
                Active
              </span>
            </div>
            <div className="relative z-10 text-[42px] font-extrabold leading-none my-2 tracking-tight drop-shadow-sm">
              <AnimatedNumber value={stats.activeCustomers ?? 0} />
            </div>
            <div className="relative z-10 flex items-center justify-between text-[12.5px] font-semibold text-white/90">
              <span>Cargo Shippers</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </div>
          </Link>

          <Link
            to="/admin/trips"
            className="group kpi-tile stat-card-trips p-5 text-white flex flex-col justify-between min-h-[160px] animate-bounce-in stagger-3"
          >
            <Truck className="w-24 h-24 absolute -right-5 -bottom-5 text-white/15 group-hover:scale-125 group-hover:translate-x-2 transition-transform duration-500" />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-white/90">
                Active Trips
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 text-white text-[10px] font-extrabold uppercase">
                <Radio className="w-2.5 h-2.5 animate-pulse" />
                {stats.liveTripsCount ?? 0} Live
              </span>
            </div>
            <div className="relative z-10 text-[42px] font-extrabold leading-none my-2 tracking-tight drop-shadow-sm">
              <AnimatedNumber value={stats.activeTrips ?? 0} />
            </div>
            <div className="relative z-10 flex items-center justify-between text-[12.5px] font-semibold text-white/90">
              <span>Leads &amp; Postings</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </div>
          </Link>

          <Link
            to="/admin/customers"
            className="group kpi-tile stat-card-blocked p-5 text-white flex flex-col justify-between min-h-[160px] animate-bounce-in stagger-4"
          >
            <Ban className="w-24 h-24 absolute -right-5 -bottom-5 text-white/15 group-hover:scale-125 group-hover:rotate-12 transition-transform duration-500" />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-white/90">
                Blocked Accounts
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 text-white text-[10px] font-extrabold uppercase">
                Audited
              </span>
            </div>
            <div className="relative z-10 text-[42px] font-extrabold leading-none my-2 tracking-tight drop-shadow-sm">
              <AnimatedNumber value={stats.blockedAccounts ?? 0} />
            </div>
            <div className="relative z-10 flex items-center justify-between text-[12.5px] font-semibold text-white/90">
              <span>Blocked Accounts</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </div>
          </Link>
        </div>
      </section>

      {/* Card 2: K3 Ledger & Subscription Revenue */}
      <section className="bg-white/95 rounded-3xl border border-slate-200/75 shadow-sm p-6 sm:p-7 animate-fade-in-up stagger-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <h3 className="text-[12px] font-extrabold uppercase tracking-[0.1em] text-slate-500">
            K3 Ledger &amp; Subscription Revenue
          </h3>
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold tracking-wide self-start sm:self-auto">
            <span className="pulse-dot text-emerald-500" />
            {data?.syncStatus || 'STATUS: LIVE SYNC'}
          </span>
        </div>

        <div className="flex flex-wrap items-baseline gap-3 mt-2">
          <span className="text-[42px] font-extrabold tracking-tight text-slate-900 leading-none">
            <AnimatedNumber value={ledger.pendingDues ?? 0} prefix="₹" />
          </span>
          <span className="text-[15px] font-bold text-slate-500">Pending K3 Dues</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 mt-4">
          <span className="px-3.5 py-1.5 rounded-2xl bg-brand-soft border border-brand-soft text-[12.5px] text-slate-600 hover:scale-[1.03] transition-transform">
            Fees Collected:{' '}
            <strong className="font-extrabold text-brand">
              <AnimatedNumber value={ledger.feesCollected ?? 0} prefix="₹" />
            </strong>
          </span>
          <span className="px-3.5 py-1.5 rounded-2xl bg-pink-50 border border-pink-100 text-[12.5px] text-slate-600 hover:scale-[1.03] transition-transform">
            Subscription Revenue:{' '}
            <strong className="font-extrabold text-pink-600">
              <AnimatedNumber value={ledger.subscriptionRevenue ?? 0} prefix="₹" />
            </strong>
          </span>
          <span className="px-3.5 py-1.5 rounded-2xl bg-emerald-50 border border-emerald-100 text-[12.5px] text-slate-600 hover:scale-[1.03] transition-transform">
            Admin Wallet:{' '}
            <strong className="font-extrabold text-emerald-700">
              <AnimatedNumber value={ledger.adminWallet ?? 0} prefix="₹" decimals={2} />
            </strong>
          </span>
          <span className="px-3.5 py-1.5 rounded-2xl bg-amber-50 border border-amber-100 text-[12.5px] text-slate-600 hover:scale-[1.03] transition-transform">
            Global Commission:{' '}
            <strong className="font-extrabold text-amber-700">{ledger.globalCommission ?? 2}%</strong>
          </span>
        </div>

        {/* Vibrant Animated Progress Bar */}
        <div className="mt-5 h-3 w-full rounded-full bg-slate-100 overflow-hidden flex gap-0.5 p-0.5">
          <div
            className="h-full bg-brand-gradient rounded-full transition-all duration-700"
            style={{ width: `${feePct}%` }}
            title={`K3 Fees Collected (${feePct}%)`}
          />
          <div
            className="h-full bg-gradient-to-r from-pink-500 to-rose-500 rounded-full transition-all duration-700"
            style={{ width: `${subPct}%` }}
            title={`Subscription Revenue (${subPct}%)`}
          />
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-700"
            style={{ width: `${duePct}%` }}
            title={`Pending K3 Dues (${duePct}%)`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-5">
          <Link
            to="/admin/commission"
            className="btn-press btn-shine inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-brand-gradient text-white text-[13px] font-extrabold shadow-brand"
          >
            <Percent className="w-4 h-4" />
            Commission
          </Link>
          <Link
            to="/admin/wallet"
            className="btn-press btn-shine inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-[13px] font-extrabold shadow-lg shadow-emerald-600/20"
          >
            <Wallet className="w-4 h-4" />
            Wallet &amp; Ledger
          </Link>
          <Link
            to="/admin/subscriptions"
            className="btn-press btn-shine inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white text-[13px] font-extrabold shadow-lg shadow-slate-900/20"
          >
            <CreditCard className="w-4 h-4" />
            Subscriptions
          </Link>
        </div>

        {pendingDrivers > 0 ? (
          <div className="mt-6 rounded-2xl bg-gradient-to-r from-orange-50 via-amber-50 to-pink-50 border border-orange-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-attention-glow">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-orange-400 to-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[14.5px] font-extrabold text-slate-900">
                  Attention: Driver Verification Pending
                </p>
                <p className="text-[13px] text-slate-600 mt-0.5">
                  <strong>{pendingDrivers}</strong> driver {pendingDrivers === 1 ? 'profile needs' : 'profiles need'} identity document inspection &amp; RC verification.
                </p>
              </div>
            </div>
            <Link
              to="/admin/driver-kyc"
              className="group btn-press btn-shine inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-orange-500 to-pink-500 text-white text-[13px] font-extrabold shrink-0 shadow-lg shadow-orange-500/25"
            >
              Review Drivers
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[14px] font-extrabold text-emerald-950">All Driver Verifications Complete!</p>
              <p className="text-[13px] text-emerald-800/80">
                Every Aadhaar and vehicle RC submission has been reviewed and approved.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Section 3: Operations Management */}
      <section className="space-y-4 animate-fade-in-up stagger-3">
        <h2 className="text-[19px] font-extrabold tracking-tight text-slate-900 px-0.5">
          Operations Management
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              to: '/admin/driver-kyc',
              icon: ShieldCheck,
              iconBg: 'bg-brand-soft text-brand group-hover-brand-gradient group-hover:text-white',
              title: 'Driver Verification',
              desc: 'Review driver Aadhaar cards, vehicle RCs, and grant instant approvals.',
              linkText: 'Inspect Queue',
              linkColor: 'text-brand',
            },
            {
              to: '/admin/customers',
              icon: Users,
              iconBg: 'bg-orange-50 text-orange-600 group-hover:bg-gradient-to-br group-hover:from-orange-500 group-hover:to-pink-500 group-hover:text-white',
              title: 'Customer Governance',
              desc: 'Inspect shipper accounts, check GST details, and manage suspensions.',
              linkText: 'Manage Shippers',
              linkColor: 'text-orange-600',
            },
            {
              to: '/admin/trips',
              icon: Truck,
              iconBg: 'bg-teal-50 text-teal-600 group-hover:bg-gradient-to-br group-hover:from-teal-500 group-hover:to-cyan-500 group-hover:text-white',
              title: 'Trip & Booking Monitor',
              desc: 'Track live highway postings, loads, and handle disputed trips.',
              linkText: 'Monitor Loads',
              linkColor: 'text-teal-600',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.title} to={item.to} className="group card-interactive p-6 flex flex-col justify-between">
                <div>
                  <div className={`w-12 h-12 rounded-2xl ${item.iconBg} flex items-center justify-center mb-4 transition-all duration-300 icon-pop shadow-sm`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-[16.5px] font-extrabold text-slate-900">{item.title}</h3>
                  <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">{item.desc}</p>
                </div>
                <div className={`mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold ${item.linkColor}`}>
                  {item.linkText}
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-2 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent Trips Preview */}
      {recentTrips.length > 0 && (
        <section className="bg-white/95 rounded-3xl border border-slate-200/75 shadow-sm overflow-hidden animate-fade-in-up stagger-4">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Recent Trip Postings</h3>
              <p className="text-xs text-slate-500">Click any row to open full dispatch controls</p>
            </div>
            <Link to="/admin/trips" className="group inline-flex items-center gap-1 text-xs font-extrabold text-brand hover:underline">
              View All Trips
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recentTrips.slice(0, 4).map((t) => (
              <Link key={t._id} to="/admin/trips" className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 table-row-hover group">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-brand-soft text-brand flex items-center justify-center shrink-0 icon-pop">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-extrabold text-slate-900 truncate">
                      {t.origin} → {t.destination}
                    </p>
                    <p className="text-[11.5px] text-slate-500 truncate">
                      {t.bookingCode} • {t.customerName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                  <span className="text-[13px] font-extrabold text-slate-900 tabular-nums">
                    ₹{Number(t.fareAmount || 0).toLocaleString('en-IN')}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold capitalize border ${
                      t.status === 'live'
                        ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
                        : t.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : t.status === 'cancelled'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-orange-50 text-orange-700 border-orange-200'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Animated Gradient Footer Banner */}
      <div className="rounded-3xl bg-hero-banner text-white px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl animate-fade-in-up stagger-5">
        <div>
          <p className="text-sm font-extrabold flex items-center gap-2">
            <span className="pulse-dot text-emerald-300" />
            K3 Transport Co. • Network Dispatch Ready
          </p>
          <p className="text-xs text-white/85 mt-1">
            Live network active • {stats.totalVehicles ?? 0} fleet vehicles synced
          </p>
        </div>
        <Link
          to="/"
          className="btn-press btn-shine inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-white text-slate-900 text-xs font-extrabold hover:bg-slate-50 shadow-lg self-start sm:self-auto"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open Public Website
        </Link>
      </div>
    </div>
  );
}
