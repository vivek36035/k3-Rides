import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  ShieldCheck,
  Truck,
  Megaphone,
  Users,
  CalendarDays,
  CreditCard,
  Percent,
  Wallet,
  Settings,
  ExternalLink,
  LogOut,
  Search,
  Bell,
  User,
  ChevronDown,
  Menu,
  X,
  Calendar,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import K3Logo from './K3Logo';
import ThemeSwitcher from './ThemeSwitcher';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';

const navItems = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutGrid },
  { label: 'Driver KYC', to: '/admin/driver-kyc', icon: ShieldCheck, showPendingBadge: true },
  { label: 'Vehicles', to: '/admin/vehicles', icon: Truck },
  { label: 'Advertise Banners', to: '/admin/banners', icon: Megaphone },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Trips & Bookings', to: '/admin/trips', icon: CalendarDays },
  { label: 'Subscriptions', to: '/admin/subscriptions', icon: CreditCard },
  { label: 'Commission', to: '/admin/commission', icon: Percent },
  { label: 'Wallet', to: '/admin/wallet', icon: Wallet },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

const pageTitles = {
  '/admin/dashboard': { title: 'Dashboard Overview', desc: 'Your live command hub for fleet, KYC & revenue' },
  '/admin/driver-kyc': { title: 'Driver KYC Verification', desc: 'Review Aadhaar, DL & RC submissions quickly' },
  '/admin/vehicles': { title: 'Vehicles & Fleet', desc: 'Track commercial trucks & RC approvals' },
  '/admin/banners': { title: 'Advertise Banners', desc: 'Manage promos synced to the public website' },
  '/admin/customers': { title: 'Customer Governance', desc: 'Keep shipper accounts healthy & verified' },
  '/admin/trips': { title: 'Trips & Bookings', desc: 'Monitor live routes, loads & dispatch actions' },
  '/admin/subscriptions': { title: 'Subscriptions & Plans', desc: 'Manage driver & shipper membership tiers' },
  '/admin/commission': { title: 'Commission Controls', desc: 'Fine-tune platform rates & preview earnings' },
  '/admin/wallet': { title: 'Wallet & K3 Ledger', desc: 'Settle dues & explore cashflow trends' },
  '/admin/settings': { title: 'Platform Settings', desc: 'Brand, smart alerts & database status' },
};

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const searchRef = useRef(null);
  const adminRef = useRef(null);
  const notifRef = useRef(null);

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const currentMeta = pageTitles[location.pathname] || pageTitles['/admin/dashboard'];

  useEffect(() => {
    setMobileOpen(false);
    api
      .dashboard()
      .then((d) => setPendingCount(d.stats?.pendingDrivers ?? 0))
      .catch(() => {});
  }, [location.pathname]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      api
        .search(q)
        .then((res) => {
          setSearchResults(res);
          setSearchOpen(true);
        })
        .catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (adminRef.current && !adminRef.current.contains(e.target)) setAdminMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function handleLogout() {
    await logout();
    navigate('/admin/login');
  }

  const hasResults =
    searchResults &&
    (searchResults.drivers?.length > 0 ||
      searchResults.customers?.length > 0 ||
      searchResults.trips?.length > 0);

  return (
    <div className="min-h-screen flex">
      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 z-30 bg-slate-950/45 backdrop-blur-sm lg:hidden transition-opacity duration-300 ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setMobileOpen(false)}
      />

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen shrink-0 bg-white/92 backdrop-blur-xl border-r border-slate-200/75 shadow-[6px_0_28px_-18px_rgba(67,56,202,0.18)] flex flex-col justify-between transition-all duration-300 ${
          collapsed ? 'lg:w-[82px]' : 'lg:w-[254px]'
        } w-[258px] ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Top brand + nav */}
        <div className="flex flex-col min-h-0 flex-1">
          <div className={`px-4 pt-4 pb-3 flex items-center ${collapsed ? 'justify-center' : 'justify-between'}`}>
            <Link
              to="/admin/dashboard"
              className="focus:outline-none hover:scale-[1.04] active:scale-95 transition-transform duration-200"
            >
              <K3Logo size="md" showWordmark={!collapsed} />
            </Link>
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 active:scale-90 transition-all"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className={`px-4 pb-2 flex items-center ${collapsed ? 'justify-center' : 'justify-between'}`}>
            {!collapsed && (
              <span className="text-[10.5px] font-extrabold tracking-[0.14em] text-slate-400 uppercase">
                Operations
              </span>
            )}
            <button
              onClick={() => setCollapsed((v) => !v)}
              className="hidden lg:inline-flex p-1.5 rounded-xl text-slate-400 hover:text-brand hover:bg-brand-soft active:scale-90 transition-all"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </div>

          <nav className="px-3 space-y-1 overflow-y-auto flex-1 pb-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `group relative flex items-center ${
                      collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
                    } py-2.5 rounded-2xl text-[13.5px] transition-all duration-200 active:scale-[0.96] ${
                      isActive
                        ? 'bg-brand-gradient text-white font-bold shadow-brand'
                        : 'text-slate-600 font-medium hover:bg-brand-soft hover:text-brand hover:translate-x-1'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 icon-pop ${
                            isActive ? 'text-white' : 'text-slate-400 group-hover:text-brand'
                          }`}
                          strokeWidth={isActive ? 2.3 : 1.9}
                        />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </span>

                      {item.showPendingBadge && pendingCount > 0 && !collapsed && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            isActive
                              ? 'bg-white/25 text-white'
                              : 'bg-orange-100 text-orange-700 border border-orange-200 animate-pulse'
                          }`}
                        >
                          {pendingCount}
                        </span>
                      )}
                      {item.showPendingBadge && pendingCount > 0 && collapsed && (
                        <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-orange-500 ring-2 ring-white animate-pulse" />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom links + Truck visual card */}
        <div className="border-t border-slate-200/75 px-3 pt-3 pb-3 space-y-1 bg-white/80">
          <Link
            to="/"
            title={collapsed ? 'View Website' : undefined}
            className={`group flex items-center ${
              collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
            } py-2 rounded-2xl text-[13px] font-semibold text-slate-600 hover:bg-brand-soft hover:text-brand active:scale-[0.96] transition-all`}
          >
            <ExternalLink className="w-[18px] h-[18px] text-slate-400 group-hover:text-brand icon-pop" strokeWidth={1.9} />
            {!collapsed && <span>View Website</span>}
          </Link>

          <button
            onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
            className={`group w-full flex items-center ${
              collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
            } py-2 rounded-2xl text-[13px] font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 active:scale-[0.96] transition-all`}
          >
            <LogOut className="w-[18px] h-[18px] text-slate-400 group-hover:text-rose-600 group-hover:-translate-x-1 transition-all" strokeWidth={1.9} />
            {!collapsed && <span>Logout</span>}
          </button>

          {!collapsed && (
            <Link
              to="/admin/vehicles"
              className="block mt-2 rounded-2xl overflow-hidden border border-slate-200/80 shadow-md hover:shadow-xl transition-all duration-300 group active:scale-[0.97]"
            >
              <div className="relative h-[94px] w-full overflow-hidden">
                <img
                  src="/images/sidebar-truck.jpg"
                  alt="K3 Rides Freight Truck"
                  className="w-full h-full object-cover object-center group-hover:scale-110 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white">
                  <span className="text-[11px] font-extrabold flex items-center gap-1.5">
                    <span className="pulse-dot text-emerald-400" />
                    Fleet Active
                  </span>
                  <span className="text-[10.5px] font-bold inline-flex items-center gap-0.5 opacity-95 group-hover:translate-x-1 transition-transform">
                    Open <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Glass Header */}
        <header className="sticky top-0 z-20 glass-panel border-b border-slate-200/60 px-5 sm:px-8 py-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3.5">
          <div className="flex items-start gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden mt-0.5 p-2.5 rounded-2xl bg-white border border-slate-200 text-slate-700 shadow-sm active:scale-90 transition-all"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div key={location.pathname} className="animate-fade-in-up">
              <h1 className="text-[24px] sm:text-[27px] font-extrabold tracking-tight text-slate-900 leading-tight">
                {currentMeta.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12.5px] font-medium text-slate-500 mt-0.5">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-brand" />
                  {formattedDate}
                </span>
                <span className="hidden sm:inline text-slate-300">•</span>
                <span className="hidden sm:inline">{currentMeta.desc}</span>
              </div>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex flex-wrap items-center gap-2.5 self-end xl:self-auto">
            {/* Live Color Theme Switcher */}
            <ThemeSwitcher />

            {/* Search Box */}
            <div ref={searchRef} className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchResults && setSearchOpen(true)}
                placeholder="Search drivers, trips..."
                className="w-[180px] sm:w-[230px] focus:sm:w-[270px] h-10 pl-10 pr-4 rounded-full bg-white border border-slate-200 text-[13px] text-slate-700 placeholder:text-slate-400 focus:outline-none shadow-sm transition-all duration-300"
              />
              {searchOpen && searchResults && (
                <div className="absolute right-0 mt-2.5 w-80 bg-white rounded-3xl border border-slate-200/90 shadow-2xl py-2 z-50 animate-modal-pop">
                  {!hasResults ? (
                    <p className="px-4 py-4 text-xs text-slate-500 text-center">
                      No matches found for &ldquo;{searchQuery}&rdquo;.
                    </p>
                  ) : (
                    <>
                      {searchResults.drivers?.length > 0 && (
                        <div className="px-2.5 py-1.5">
                          <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Drivers
                          </p>
                          {searchResults.drivers.map((d) => (
                            <button
                              key={d._id}
                              onClick={() => {
                                setSearchOpen(false);
                                navigate('/admin/driver-kyc');
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-brand-soft active:scale-[0.98] transition-all flex items-center justify-between"
                            >
                              <span className="text-xs font-bold text-slate-800">{d.name}</span>
                              <span className="text-[11px] font-mono text-slate-500">{d.vehiclePlate}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.customers?.length > 0 && (
                        <div className="px-2.5 py-1.5 border-t border-slate-100">
                          <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Customers
                          </p>
                          {searchResults.customers.map((c) => (
                            <button
                              key={c._id}
                              onClick={() => {
                                setSearchOpen(false);
                                navigate('/admin/customers');
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-orange-50 active:scale-[0.98] transition-all flex items-center justify-between"
                            >
                              <span className="text-xs font-bold text-slate-800">{c.company}</span>
                              <span className="text-[11px] text-slate-500">{c.city}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.trips?.length > 0 && (
                        <div className="px-2.5 py-1.5 border-t border-slate-100">
                          <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Trips
                          </p>
                          {searchResults.trips.map((t) => (
                            <button
                              key={t._id}
                              onClick={() => {
                                setSearchOpen(false);
                                navigate('/admin/trips');
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-teal-50 active:scale-[0.98] transition-all flex items-center justify-between"
                            >
                              <span className="text-xs font-bold text-slate-800">{t.bookingCode}</span>
                              <span className="text-[11px] text-slate-500 truncate max-w-[130px]">
                                {t.origin} → {t.destination}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="group w-10 h-10 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-600 hover:text-brand hover:border-brand-soft hover:shadow-md active:scale-90 transition-all relative"
                aria-label="Notifications"
              >
                <Bell className="w-[18px] h-[18px] bell-swing" strokeWidth={1.9} />
                {pendingCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-orange-500 ring-2 ring-white animate-pulse" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2.5 w-80 bg-white rounded-3xl border border-slate-200 shadow-2xl p-4 z-50 animate-modal-pop">
                  <div className="flex items-center justify-between mb-2.5 px-1">
                    <p className="text-xs font-extrabold text-slate-900">Operations Alerts</p>
                    <span className="text-[10.5px] font-bold text-brand bg-brand-soft px-2.5 py-0.5 rounded-full">
                      {pendingCount > 0 ? `${pendingCount} New` : 'All Clear'}
                    </span>
                  </div>
                  {pendingCount > 0 ? (
                    <button
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/admin/driver-kyc');
                      }}
                      className="w-full text-left p-3.5 rounded-2xl bg-orange-50 border border-orange-200/80 hover:bg-orange-100 hover:-translate-y-0.5 active:scale-[0.98] transition-all"
                    >
                      <p className="text-xs font-extrabold text-orange-900 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                        {pendingCount} Driver KYC Pending
                      </p>
                      <p className="text-[11px] text-orange-800/80 mt-0.5">
                        Tap to review Aadhaar and vehicle RC documents.
                      </p>
                    </button>
                  ) : (
                    <p className="text-xs text-slate-500 px-2 py-4 text-center">
                      All driver verifications are up to date!
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Admin Profile Pill */}
            <div ref={adminRef} className="relative">
              <button
                onClick={() => setAdminMenuOpen((v) => !v)}
                className="h-10 pl-1.5 pr-3.5 rounded-full bg-white border border-slate-200 shadow-sm flex items-center gap-2.5 hover:border-brand-soft hover:shadow-md active:scale-95 transition-all"
              >
                <span className="w-7 h-7 rounded-full bg-brand-gradient flex items-center justify-center text-white shadow-sm">
                  <User className="w-3.5 h-3.5" strokeWidth={2.4} />
                </span>
                <span className="text-[13px] font-bold text-slate-800 hidden sm:inline">
                  {user?.name || 'Admin'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                    adminMenuOpen ? 'rotate-180 text-brand' : ''
                  }`}
                />
              </button>
              {adminMenuOpen && (
                <div className="absolute right-0 mt-2.5 w-56 bg-white rounded-3xl border border-slate-200 shadow-2xl py-2 z-50 animate-modal-pop">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <p className="text-xs font-extrabold text-slate-900">{user?.name || 'Admin'}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email || ''}</p>
                  </div>
                  <Link
                    to="/admin/settings"
                    onClick={() => setAdminMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-brand-soft hover:text-brand transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Platform Settings
                  </Link>
                  <Link
                    to="/"
                    onClick={() => setAdminMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-brand-soft hover:text-brand transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    View Live Website
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Animated Page Outlet */}
        <main className="flex-1 px-5 sm:px-8 pt-6 pb-12">
          <div key={location.pathname} className="animate-page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
