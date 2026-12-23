import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Truck,
  ShieldCheck,
  MapPin,
  Clock,
  ArrowRight,
  Phone,
  Mail,
  CheckCircle2,
  Package,
  BarChart3,
  Lock,
  Navigation,
  Sparkles,
  Check,
  Zap,
  Menu,
  X,
  ArrowUp,
  ChevronDown,
  User,
} from 'lucide-react';
import K3Logo from '../components/K3Logo';
import ThemeSwitcher from '../components/ThemeSwitcher';
import AnimatedNumber from '../components/AnimatedNumber';
import RippleButton from '../components/RippleButton';
import LiveTravelScene from '../components/LiveTravelScene';
import LocationAutocomplete from '../components/LocationAutocomplete';
import ScrollReveal from '../components/ScrollReveal';
import { api } from '../api/client';
import { useToast } from '../components/Toast';

const fleetOptions = [
  { name: '14FT Open Body', cap: '9 Tons', maxTons: 9, ideal: 'Agri, steel & construction', ratePerKm: 42 },
  { name: '17FT Closed Truck', cap: '12 Tons', maxTons: 12, ideal: 'FMCG & electronics', ratePerKm: 52 },
  { name: '20FT Container', cap: '18 Tons', maxTons: 18, ideal: 'Intercity factory freight', ratePerKm: 64 },
  { name: '32FT Multi-Axle', cap: '28 Tons', maxTons: 28, ideal: 'Bulk industrial & auto', ratePerKm: 82 },
];

export default function HomePage() {
  const { showToast } = useToast();
  const [summary, setSummary] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [bookedTrip, setBookedTrip] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [activeSection, setActiveSection] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);
  const [weightWarning, setWeightWarning] = useState('');
  const [form, setForm] = useState({
    origin: '',
    destination: '',
    customerName: '',
    customerPhone: '',
    vehicleType: '20FT Container',
    loadWeightTons: '10',
    material: '',
  });

  useEffect(() => {
    api
      .publicSummary()
      .then(setSummary)
      .catch(() => {});
  }, []);

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY || 0;
      setScrolled(y > 24);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(docHeight > 0 ? Math.min(100, Math.round((y / docHeight) * 100)) : 0);

      const sections = ['services', 'fleet', 'plans', 'book-load'];
      let current = '';
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 140) current = id;
      }
      setActiveSection(current);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function selectTruckAndScroll(truckName) {
    setForm((prev) => ({ ...prev, vehicleType: truckName }));
    showToast(`${truckName} selected for your booking`, 'info');
    document.getElementById('book-load')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleBook(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const trip = await api.createPublicTrip(form);
      setBookedTrip(trip);
      showToast(`Load posted! Booking ID: ${trip.bookingCode}`);
      setForm({
        origin: '',
        destination: '',
        customerName: '',
        customerPhone: '',
        vehicleType: '20FT Container',
        loadWeightTons: '10',
        material: '',
      });
    } catch (err) {
      showToast(err.message || 'Could not submit load posting', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  const activeHeroBanner = summary?.banners?.find((b) => b.placement === 'Home Hero');
  const selectedTruckMeta = fleetOptions.find((f) => f.name === form.vehicleType) || fleetOptions[2];
  const roughEstFare = Math.round((320 * selectedTruckMeta.ratePerKm + Number(form.loadWeightTons || 5) * 320) / 100) * 100;

  return (
    <div className="min-h-screen text-slate-900">
      {/* Animated Theme-Matched Glass Navbar */}
      <header
        className={`sticky top-0 z-30 transition-all duration-300 ${
          scrolled
            ? 'glass-panel shadow-lg shadow-slate-900/5 border-b border-brand-soft'
            : 'bg-white/85 backdrop-blur-md border-b border-slate-200/70'
        }`}
      >
        {/* Flowing top gradient accent bar */}
        <div className="h-[3px] w-full bg-hero-banner" />

        <div
          className={`max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between gap-3 transition-all duration-300 ${
            scrolled ? 'h-[62px]' : 'h-[72px]'
          }`}
        >
          <Link
            to="/"
            className="shrink-0 hover:scale-[1.04] active:scale-95 transition-transform duration-200"
          >
            <K3Logo size="md" showWordmark />
          </Link>

          <nav className="hidden lg:flex items-center gap-1.5 text-[13px] font-bold text-slate-600">
            {[
              { href: '#services', id: 'services', label: 'Services' },
              { href: '#fleet', id: 'fleet', label: 'Fleet' },
              { href: '#plans', id: 'plans', label: 'Plans' },
              { href: '#book-load', id: 'book-load', label: 'Book a Load' },
            ].map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={`btn-press btn-shine px-3.5 py-2 rounded-xl transition-all duration-300 ${
                    isActive
                      ? 'bg-brand-gradient text-white shadow-brand'
                      : 'hover-brand-gradient'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <Link
              to="/track"
              className="btn-press btn-shine px-3.5 py-2 rounded-xl hover-brand-gradient transition-all duration-300"
            >
              Track Trip
            </Link>
            <Link
              to="/driver-register"
              className="btn-press btn-shine px-3.5 py-2 rounded-xl hover-brand-gradient transition-all duration-300"
            >
              Drive With Us
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeSwitcher compact />

            {/* Unified Customer & Driver Login Dropdown Box */}
            <div
              className="relative hidden sm:block"
              onMouseEnter={() => setLoginMenuOpen(true)}
              onMouseLeave={() => setLoginMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => setLoginMenuOpen((v) => !v)}
                className="btn-press btn-shine inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-brand-soft bg-white text-xs sm:text-[13px] font-extrabold text-brand hover-brand-gradient hover:border-transparent shadow-sm transition-all duration-300"
              >
                <User className="w-3.5 h-3.5" />
                Login
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-300 ${
                    loginMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {loginMenuOpen && (
                <div className="absolute right-0 top-full pt-2 w-64 z-50">
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl p-2 space-y-1.5 animate-modal-pop">
                    <Link
                      to="/customer/login"
                      onClick={() => setLoginMenuOpen(false)}
                      className="group flex items-center gap-3 p-2.5 rounded-xl hover:bg-gradient-to-r hover:from-violet-500 hover:to-fuchsia-500 hover:text-white transition-all duration-200 active:scale-[0.97]"
                    >
                      <span className="w-9 h-9 rounded-xl bg-brand-soft text-brand group-hover:bg-white/20 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                        <User className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold">Customer Login</p>
                        <p className="text-[11px] opacity-75">My bookings &amp; GST bills</p>
                      </div>
                    </Link>

                    <Link
                      to="/driver/login"
                      onClick={() => setLoginMenuOpen(false)}
                      className="group flex items-center gap-3 p-2.5 rounded-xl hover:bg-gradient-to-r hover:from-orange-500 hover:to-pink-500 hover:text-white transition-all duration-200 active:scale-[0.97]"
                    >
                      <span className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 group-hover:bg-white/20 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                        <Truck className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold">Driver Login</p>
                        <p className="text-[11px] opacity-75">Accept loads &amp; payouts</p>
                      </div>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/admin/dashboard"
              className="hidden sm:inline-flex btn-press btn-shine items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-gradient text-white text-xs sm:text-[13px] font-bold shadow-brand"
            >
              <Lock className="w-3.5 h-3.5" />
              Admin
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden btn-press p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-brand"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Scroll Progress Line */}
        <div className="h-[2px] w-full bg-transparent">
          <div
            className="h-full bg-brand-gradient transition-all duration-150"
            style={{ width: `${scrollPct}%` }}
          />
        </div>

        {/* Mobile Animated Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white/95 backdrop-blur-xl border-b border-slate-200 px-5 py-4 space-y-2 animate-fade-in-up">
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <a href="#services" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-xl bg-slate-50 text-slate-700 hover:bg-brand-soft hover:text-brand">Services</a>
              <a href="#fleet" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-xl bg-slate-50 text-slate-700 hover:bg-brand-soft hover:text-brand">Fleet</a>
              <a href="#book-load" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-xl bg-slate-50 text-slate-700 hover:bg-brand-soft hover:text-brand">Book a Load</a>
              <Link to="/track" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-xl bg-brand-soft text-brand">Track Trip</Link>
              <Link to="/driver-register" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-xl bg-slate-50 text-slate-700">Drive With Us</Link>
              <Link to="/driver/login" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-xl bg-slate-50 text-slate-700">Driver Login</Link>
              <Link to="/customer/register" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-xl bg-slate-50 text-slate-700">Customer Login</Link>
              <Link to="/admin/dashboard" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-xl bg-brand-gradient text-white text-center">Admin Panel</Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section (First above the fold) */}
      <section className="relative overflow-hidden bg-[#1a1033] text-white">
        <img
          src={activeHeroBanner?.imageUrl || '/images/hero-fleet.jpg'}
          alt="K3 Transport Co. Freight Fleet"
          className="absolute inset-0 w-full h-full object-cover opacity-40 animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a0b38]/95 via-[#3b1578]/78 to-[#831843]/45" />
        {/* Ambient Glowing Orbs */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl animate-blob pointer-events-none" />
        <div className="absolute -bottom-32 right-12 w-80 h-80 rounded-full bg-emerald-400/15 blur-3xl animate-blob pointer-events-none" style={{ animationDelay: '3s' }} />

        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-28 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6 animate-fade-in-up">
            <span className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-xs font-bold backdrop-blur-sm">
              <span className="pulse-dot text-emerald-400" />
              Pan-India Live GPS Freight Network
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.06]">
              We Drive Your{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-pink-300 to-cyan-300">
                Business
              </span>{' '}
              Across Every Highway.
            </h1>

            <p className="text-base sm:text-lg text-slate-200/95 max-w-xl leading-relaxed">
              {activeHeroBanner?.subtitle ||
                'Connect with Aadhaar & RC verified drivers, book reliable intercity trucks in minutes, and track every shipment in real time through K3 Rides.'}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href="#book-load"
                className="group btn-press btn-shine inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-gradient shadow-brand text-white font-bold text-sm shadow-xl shadow-blue-900/50"
              >
                {activeHeroBanner?.ctaLabel || 'Book a Truck / Post Load'}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
              <Link
                to="/driver-register"
                className="btn-press inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-sm backdrop-blur-md"
              >
                Register as Driver
              </Link>
              <Link
                to="/admin/dashboard"
                className="btn-press inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-black/25 hover:bg-black/40 border border-white/20 text-white/95 font-bold text-sm backdrop-blur-md"
              >
                Admin Console
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-7 max-w-lg border-t border-white/15">
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-white">
                  <AnimatedNumber value={summary?.totalTripsCompleted ?? 1243} suffix="+" />
                </p>
                <p className="text-xs text-slate-300 mt-0.5">Trips Completed</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-white">18 States</p>
                <p className="text-xs text-slate-300 mt-0.5">Active Corridors</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-white">99.2%</p>
                <p className="text-xs text-slate-300 mt-0.5">On-Time Delivery</p>
              </div>
            </div>
          </div>

          {/* Floating Promo Card */}
          <div className="lg:col-span-5 animate-fade-in-up stagger-2">
            <div className="animate-float-slow rounded-3xl bg-white/95 backdrop-blur-xl text-slate-900 p-6 shadow-2xl border border-white/60">
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-brand">
                  <Zap className="w-3.5 h-3.5" />
                  Live Network Pulse
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  <span className="pulse-dot text-emerald-500" />
                  Operational
                </span>
              </div>

              <div className="rounded-2xl overflow-hidden mb-4 group">
                <img
                  src="/images/sidebar-truck.jpg"
                  alt="Highway cargo truck"
                  className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-700"
                />
              </div>

              <h3 className="font-extrabold text-lg text-slate-900">
                {activeHeroBanner?.title || 'Zero Commission on First 3 Intercity Loads'}
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Verified Aadhaar/RC commercial fleet with transparent 2% standard platform commission.
              </p>

              <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-100 text-xs">
                <div className="bg-brand-soft border border-blue-100 rounded-2xl p-3.5 hover:scale-[1.02] transition-transform">
                  <span className="text-slate-500 font-medium">Verified Drivers</span>
                  <p className="text-xl font-extrabold text-brand mt-0.5">
                    <AnimatedNumber value={summary?.verifiedDrivers ?? 3} />
                  </p>
                </div>
                <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-3.5 hover:scale-[1.02] transition-transform">
                  <span className="text-slate-500 font-medium">Active Shippers</span>
                  <p className="text-xl font-extrabold text-[#0f764a] mt-0.5">
                    <AnimatedNumber value={summary?.activeShippers ?? 8} />
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Live Traveling Animation Video Scene */}
      <LiveTravelScene />

      {/* Services Section */}
      <section id="services" className="relative overflow-hidden py-20 bg-gradient-to-b from-[#efecff] via-[#f4f2fd] to-[#eef2ff]">
        <div className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-violet-400/15 blur-3xl animate-blob" />
        <div className="pointer-events-none absolute top-1/3 right-0 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl animate-blob" style={{ animationDelay: '1.5s' }} />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 w-80 h-80 rounded-full bg-pink-400/12 blur-3xl animate-blob" style={{ animationDelay: '3s' }} />

        <div className="relative max-w-7xl mx-auto px-5 sm:px-8">
          <ScrollReveal className="max-w-2xl mb-12">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 border border-violet-200/80 shadow-sm text-brand text-[11px] font-extrabold uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              Why K3 Rides
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 mt-3">
              Built for Modern Freight &amp; Fleet Operations
            </h2>
            <p className="text-slate-600 mt-3 text-sm sm:text-base">
              Everything shippers, fleet owners, and dispatch administrators need on one unified MERN logistics platform.
            </p>
          </ScrollReveal>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: ShieldCheck,
                badge: 'KYC Verified',
                liveDot: false,
                cardBg: 'bg-gradient-to-br from-violet-50/90 via-white to-indigo-50/70 border-violet-200/80 hover:border-violet-400',
                bar: 'from-violet-600 via-indigo-500 to-fuchsia-500',
                iconBg: 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/25',
                pill: 'bg-violet-100/80 text-violet-700 border-violet-200',
                title: '100% Verified Drivers & RCs',
                desc: 'Every driver completes Aadhaar, Driving License, and vehicle RC inspection inside our Admin KYC console before dispatch.',
              },
              {
                icon: Navigation,
                badge: 'Live GPS',
                liveDot: true,
                cardBg: 'bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/70 border-emerald-200/80 hover:border-emerald-400',
                bar: 'from-emerald-500 via-teal-400 to-cyan-500',
                iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25',
                pill: 'bg-emerald-100/80 text-emerald-700 border-emerald-200',
                title: 'Live GPS Corridor Tracking',
                desc: 'Real-time truck telemetry across major expressways with automated arrival alerts and route status governance.',
              },
              {
                icon: BarChart3,
                badge: 'Auto Ledger',
                liveDot: false,
                cardBg: 'bg-gradient-to-br from-amber-50/80 via-white to-orange-50/60 border-amber-200/80 hover:border-amber-400',
                bar: 'from-amber-500 via-orange-500 to-pink-500',
                iconBg: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-lg shadow-orange-500/25',
                pill: 'bg-amber-100/80 text-amber-800 border-amber-200',
                title: 'Transparent Ledger & Dues',
                desc: 'Instant commission calculation, automated wallet settlement logs, and GST-ready shipper billing summaries.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <ScrollReveal key={item.title} delay={idx * 130}>
                  <div className={`relative h-full overflow-hidden group rounded-3xl border shadow-sm hover:shadow-2xl hover:-translate-y-2 p-7 transition-all duration-300 ${item.cardBg}`}>
                    <div className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${item.bar}`} />
                    <div className="flex items-start justify-between mb-5">
                      <div
                        className={`w-13 h-13 w-12 h-12 rounded-2xl ${item.iconBg} flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:-rotate-6 animate-float-slow`}
                        style={{ animationDelay: `${idx * 0.6}s` }}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-extrabold uppercase tracking-wider ${item.pill}`}>
                        {item.liveDot && <span className="pulse-dot text-emerald-500" />}
                        {item.badge}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900">{item.title}</h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="relative py-20 bg-gradient-to-b from-[#eef2ff] via-[#f5f3ff] to-[#f0f4ff] border-y border-indigo-100/80 overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <ScrollReveal className="text-center max-w-xl mx-auto mb-6">
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Book Cargo in 3 Easy Steps
            </h2>
          </ScrollReveal>

          {/* Kangaroo-style jumping person arcing over the 3 step cards with dotted path */}
          <div className="hidden md:block relative w-full -mb-2 pointer-events-none select-none z-20">
            <svg viewBox="0 0 900 150" preserveAspectRatio="none" className="w-full h-36 overflow-visible" aria-hidden="true">
              <defs>
                <path id="k3HopArc" d="M 150 138 Q 300 -18 450 138 Q 600 -18 750 138" />
                <linearGradient id="k3ArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#7c3aed" />
                  <stop offset="50%" stopColor="#0284c7" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
              </defs>

              {/* Dotted double-hop parabola arc from Box 1 -> Box 2 -> Box 3 */}
              <use
                href="#k3HopArc"
                fill="none"
                stroke="url(#k3ArcGrad)"
                strokeWidth="3"
                strokeDasharray="7 8"
                strokeLinecap="round"
                opacity="0.7"
              />

              {/* Landing dots above Box 1, Box 2, Box 3 */}
              <circle cx="150" cy="138" r="5.5" fill="#7c3aed" />
              <circle cx="450" cy="138" r="5.5" fill="#0284c7" />
              <circle cx="750" cy="138" r="5.5" fill="#059669" />

              {/* Jumping man icon hopping slowly like a kangaroo along the exact dotted arcs */}
              <g>
                <animateMotion
                  dur="6.5s"
                  repeatCount="indefinite"
                  keyPoints="0;0;0.5;0.5;1;1"
                  keyTimes="0;0.1;0.45;0.55;0.9;1"
                  calcMode="spline"
                  keySplines="0.4 0 0.2 1; 0.25 0.1 0.25 1; 0.4 0 0.2 1; 0.25 0.1 0.25 1; 0.4 0 0.2 1"
                >
                  <mpath href="#k3HopArc" />
                </animateMotion>
                <g transform="translate(0, -18)">
                  {/* Soft glow shadow circle */}
                  <circle cx="0" cy="-2" r="17" fill="#ffffff" stroke="#7c3aed" strokeWidth="2.5" opacity="0.96" />
                  {/* Friendly jumping person silhouette */}
                  <circle cx="2" cy="-10" r="3.6" fill="#4f46e5" />
                  <path
                    d="M 1 -6 L -1 1 M -1 1 L -7 6 M -1 1 L 6 5 L 9 9 M 0 -3 L 7 -6 M 0 -3 L -6 -1"
                    stroke="#4f46e5"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </g>
              </g>
            </svg>
          </div>

          <div className="relative grid md:grid-cols-3 gap-6">

            {[
              {
                step: '01',
                icon: Truck,
                cardBg: 'bg-gradient-to-br from-violet-50/80 to-white border-violet-200/80 hover:border-violet-400',
                iconBg: 'bg-violet-600 text-white shadow-md shadow-violet-500/25',
                pill: 'bg-violet-100 text-violet-700',
                title: 'Choose Your Truck',
                desc: 'Pick the right body type and payload capacity from our fleet below.',
              },
              {
                step: '02',
                icon: MapPin,
                cardBg: 'bg-gradient-to-br from-sky-50/80 to-white border-sky-200/80 hover:border-sky-400',
                iconBg: 'bg-sky-600 text-white shadow-md shadow-sky-500/25',
                pill: 'bg-sky-100 text-sky-700',
                title: 'Post Route & Cargo',
                desc: 'Enter pickup, drop city/PIN, and contact details for instant real-km pricing.',
              },
              {
                step: '03',
                icon: Navigation,
                cardBg: 'bg-gradient-to-br from-emerald-50/80 to-white border-emerald-200/80 hover:border-emerald-400',
                iconBg: 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25',
                pill: 'bg-emerald-100 text-emerald-700',
                title: 'Verified Dispatch & GPS',
                desc: 'A KYC-verified driver accepts, verifies Pickup OTP, and shares live GPS.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <ScrollReveal key={item.step} delay={idx * 150} className="relative z-10">
                  <div className={`relative h-full p-7 rounded-3xl border shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 group ${item.cardBg}`}>
                    <div className="flex items-center justify-between mb-5">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 ${item.iconBg}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-extrabold tracking-wider ${item.pill}`}>
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-slate-900 text-lg">{item.title}</h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Fleet Selector */}
      <section id="fleet" className="py-20 bg-gradient-to-b from-[#f0f4ff] via-[#f4f3fc] to-[#eef2ff]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-soft text-brand text-[11px] font-extrabold uppercase tracking-widest">
                <Truck className="w-3.5 h-3.5" />
                Interactive Fleet
              </span>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 mt-3">
                Click a Truck to Pre-Select It
              </h2>
            </div>
            <a href="#book-load" className="group text-sm font-bold text-brand inline-flex items-center gap-1">
              Jump to Booking Form <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>
          </ScrollReveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {fleetOptions.map((truck, idx) => {
              const selected = form.vehicleType === truck.name;
              const palette = [
                { bg: 'from-violet-50/80 to-white border-violet-200/80 hover:border-violet-400', icon: 'from-violet-600 to-indigo-600', bar: 'w-2/5 bg-violet-500' },
                { bg: 'from-sky-50/80 to-white border-sky-200/80 hover:border-sky-400', icon: 'from-sky-500 to-blue-600', bar: 'w-3/5 bg-sky-500' },
                { bg: 'from-emerald-50/80 to-white border-emerald-200/80 hover:border-emerald-400', icon: 'from-emerald-500 to-teal-600', bar: 'w-4/5 bg-emerald-500' },
                { bg: 'from-amber-50/80 to-white border-amber-200/80 hover:border-amber-400', icon: 'from-amber-500 to-orange-500', bar: 'w-full bg-amber-500' },
              ][idx % 4];
              return (
                <ScrollReveal key={truck.name} delay={idx * 90}>
                  <button
                    type="button"
                    onClick={() => selectTruckAndScroll(truck.name)}
                    className={`w-full h-full btn-shine group text-left rounded-3xl p-6 border-2 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl active:scale-[0.97] bg-gradient-to-br ${
                      selected
                        ? 'border-brand ring-4 ring-brand/15 shadow-xl ' + palette.bg
                        : palette.bg
                    }`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:translate-x-1.5 bg-gradient-to-br ${palette.icon} text-white shadow-md`}>
                        <Truck className="w-6 h-6" />
                      </div>
                      {selected && (
                        <span className="w-6 h-6 rounded-full bg-brand-gradient text-white flex items-center justify-center animate-modal-pop">
                          <Check className="w-3.5 h-3.5" strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <h3 className="font-extrabold text-slate-900 text-base">{truck.name}</h3>
                    <p className="text-xs font-bold text-slate-700 mt-1">Capacity: {truck.cap}</p>
                    <div className="mt-2.5 h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-500 ${palette.bar}`} />
                    </div>
                    <p className="text-xs text-slate-500 mt-2.5">{truck.ideal}</p>
                    <p className="text-[11px] font-bold text-slate-700 mt-4 pt-3 border-t border-slate-200/70 inline-flex items-center gap-1 group-hover:text-brand">
                      {selected ? 'Selected' : 'Select truck'}
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                    </p>
                  </button>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Subscription Plans */}
      {summary?.subscriptions?.length > 0 && (
        <section id="plans" className="py-20 bg-gradient-to-b from-[#eef2ff] via-[#f3efff] to-[#f5f3ff]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <ScrollReveal className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-xs font-extrabold uppercase tracking-widest text-brand">Memberships</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 mt-2">
                Simple Pricing for Drivers &amp; Shippers
              </h2>
            </ScrollReveal>

            <div className="grid md:grid-cols-3 gap-6">
              {summary.subscriptions.map((plan, idx) => (
                <ScrollReveal key={plan._id} delay={idx * 120}>
                  <div
                    className={`h-full rounded-3xl p-7 border flex flex-col transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl ${
                      plan.badge === 'Popular'
                        ? 'bg-gradient-to-br from-[#2e1065] via-[#4c1d95] to-[#831843] text-white border-brand-soft shadow-xl'
                        : 'bg-white text-slate-900 border-slate-200 shadow-card'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs font-bold uppercase tracking-wider ${plan.badge === 'Popular' ? 'text-blue-300' : 'text-slate-500'}`}>
                        {plan.audience}
                      </span>
                      {plan.badge && (
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            plan.badge === 'Popular' ? 'bg-emerald-400/20 text-emerald-300 animate-pulse' : 'bg-brand-soft text-brand'
                          }`}
                        >
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-extrabold">{plan.name}</h3>
                    <div className="mt-4 mb-6 flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold tabular-nums">₹{plan.price}</span>
                      <span className={`text-sm ${plan.badge === 'Popular' ? 'text-slate-300' : 'text-slate-500'}`}>
                        /{plan.durationDays} days
                      </span>
                    </div>
                    <ul className="space-y-2.5 flex-1 mb-6">
                      {(plan.features || []).map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-sm">
                          <CheckCircle2 className={`w-4 h-4 mt-0.5 shrink-0 ${plan.badge === 'Popular' ? 'text-emerald-400' : 'text-emerald-600'}`} />
                          <span className={plan.badge === 'Popular' ? 'text-slate-200' : 'text-slate-600'}>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <a
                      href="#book-load"
                      className={`btn-press btn-shine w-full text-center py-3 rounded-xl font-bold text-sm ${
                        plan.badge === 'Popular'
                          ? 'bg-brand-gradient shadow-brand text-white shadow-lg'
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      Get Started
                    </a>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Book a Load Form */}
      <section id="book-load" className="py-20 bg-gradient-to-b from-[#f5f3ff] to-[#eceafe] scroll-mt-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-extrabold uppercase tracking-widest text-brand">Instant Dispatch</p>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Post a Load &amp; Go Live in the Admin Queue
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Submit your route details here. Every booking is processed instantly and appears right inside our dispatch queue under <strong>Trips &amp; Bookings</strong>.
            </p>

            {/* Live Estimate Widget */}
            <div className="rounded-2xl bg-gradient-to-br from-[var(--brand)] to-[var(--brand-end)] text-white p-5 shadow-lg shadow-blue-900/15">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Live Guide Estimate (~320 km avg)
              </p>
              <p className="text-3xl font-extrabold mt-1.5">
                <AnimatedNumber value={roughEstFare} prefix="₹" />
              </p>
              <p className="text-xs text-blue-100 mt-1">
                {form.vehicleType} • {form.loadWeightTons || 5} Tons payload
              </p>
            </div>

            <div className="space-y-3 pt-2 text-sm text-slate-700">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-brand-soft text-brand flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </span>
                <span>Avg. driver match time under 18 minutes</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Phone className="w-4 h-4" />
                </span>
                <span>+91 1800 123 4590 (24×7 Dispatch Helpline)</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                  <Mail className="w-4 h-4" />
                </span>
                <span>ops@k3rides.in</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleBook}
              className="bg-[#f8fafc] rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-elevated space-y-4"
            >
              {bookedTrip && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-modal-pop">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-extrabold">Load posted successfully!</p>
                      <p className="text-xs mt-0.5">
                        Booking Code: <strong className="font-mono">{bookedTrip.bookingCode}</strong> • Est. Fare:{' '}
                        <strong>₹{bookedTrip.fareAmount.toLocaleString('en-IN')}</strong> ({bookedTrip.distanceKm} km)
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/track?code=${encodeURIComponent(bookedTrip.bookingCode)}`}
                    className="btn-press btn-shine inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shrink-0"
                  >
                    Track Trip <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Pickup Location / PIN *</label>
                  <LocationAutocomplete
                    required
                    value={form.origin}
                    onChange={(val) => setForm((prev) => ({ ...prev, origin: val }))}
                    onSelectLocation={({ label, coords }) =>
                      setForm((prev) => ({ ...prev, origin: label, originCoords: coords }))
                    }
                    placeholder="City, village, or 6-digit PIN (e.g., 411057)"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Drop Location / PIN *</label>
                  <LocationAutocomplete
                    required
                    value={form.destination}
                    onChange={(val) => setForm((prev) => ({ ...prev, destination: val }))}
                    onSelectLocation={({ label, coords }) =>
                      setForm((prev) => ({ ...prev, destination: label, destinationCoords: coords }))
                    }
                    placeholder="City, village, or 6-digit PIN (e.g., 560001)"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Shipper / Company Name *</label>
                  <input
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    placeholder="e.g., Apex Agro Logistics"
                    className="w-full h-11 px-3.5 input-friendly"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone Number *</label>
                  <input
                    required
                    value={form.customerPhone}
                    onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                    placeholder="+91 98XXX XXXXX"
                    className="w-full h-11 px-3.5 input-friendly"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Truck Type</label>
                  <select
                    value={form.vehicleType}
                    onChange={(e) => {
                      const nextTruck = fleetOptions.find((f) => f.name === e.target.value) || fleetOptions[2];
                      const currentTons = Number(form.loadWeightTons || 1);
                      if (currentTons > nextTruck.maxTons) {
                        setWeightWarning(`Do not exceed max limit of ${nextTruck.maxTons} Tons for ${nextTruck.name}.`);
                      } else {
                        setWeightWarning('');
                      }
                      setForm({
                        ...form,
                        vehicleType: nextTruck.name,
                        loadWeightTons: currentTons > nextTruck.maxTons ? String(nextTruck.maxTons) : form.loadWeightTons,
                      });
                    }}
                    className="w-full h-11 px-3 input-friendly"
                  >
                    {fleetOptions.map((f) => (
                      <option key={f.name} value={f.name}>
                        {f.name} (Max {f.maxTons}T)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Load Weight (Tons) <span className="text-brand font-extrabold">• Max {selectedTruckMeta.maxTons}T</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={selectedTruckMeta.maxTons}
                    value={form.loadWeightTons}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '') {
                        setWeightWarning('');
                        setForm({ ...form, loadWeightTons: '' });
                        return;
                      }
                      const num = Number(val);
                      if (num > selectedTruckMeta.maxTons) {
                        setWeightWarning(`Do not exceed max limit of ${selectedTruckMeta.maxTons} Tons for ${selectedTruckMeta.name}.`);
                        setForm({ ...form, loadWeightTons: String(selectedTruckMeta.maxTons) });
                      } else {
                        setWeightWarning('');
                        setForm({ ...form, loadWeightTons: val });
                      }
                    }}
                    className={`w-full h-11 px-3.5 input-friendly ${weightWarning ? '!border-rose-400 !ring-2 !ring-rose-200' : ''}`}
                  />
                  {weightWarning && (
                    <p className="text-[11px] font-bold text-rose-600 mt-1">{weightWarning}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Material</label>
                  <div className="relative">
                    <Package className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={form.material}
                      onChange={(e) => setForm({ ...form, material: e.target.value })}
                      placeholder="FMCG / Steel"
                      className="w-full h-11 pl-9 pr-3 input-friendly"
                    />
                  </div>
                </div>
              </div>

              <RippleButton
                type="submit"
                disabled={submitting}
                className="btn-shine w-full h-12 rounded-xl bg-brand-gradient shadow-brand disabled:opacity-60 text-white font-extrabold text-sm shadow-lg shadow-brand"
              >
                {submitting ? 'Submitting Load Posting...' : 'Post Load & Get Instant Estimate'}
                <ArrowRight className="w-4 h-4" />
              </RippleButton>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#1a1033] text-slate-300 py-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <K3Logo size="sm" />
            <div className="text-xs">
              <p className="font-bold text-white">K3 Transport Co. – K3 Rides</p>
              <p className="text-slate-400">© {new Date().getFullYear()} All rights reserved.</p>
            </div>
          </div>
          <div className="flex items-center gap-6 text-xs font-semibold">
            <a href="#services" className="hover:text-white transition-colors">Services</a>
            <a href="#fleet" className="hover:text-white transition-colors">Fleet</a>
            <a href="#book-load" className="hover:text-white transition-colors">Post Load</a>
            <Link to="/admin/dashboard" className="text-blue-400 hover:text-blue-300 transition-colors">
              Admin Login →
            </Link>
          </div>
        </div>
      </footer>
      {/* Floating Back to Top Pill */}
      {scrolled && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll back to top"
          className="fixed bottom-6 right-6 z-40 btn-press btn-shine w-11 h-11 rounded-full bg-brand-gradient text-white shadow-xl shadow-brand flex items-center justify-center animate-bounce-in"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
