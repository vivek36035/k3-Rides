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
import { api } from '../api/client';
import { useToast } from '../components/Toast';

const fleetOptions = [
  { name: '14FT Open Body', cap: '9 Tons', ideal: 'Agri, steel & construction', ratePerKm: 42 },
  { name: '17FT Closed Truck', cap: '12 Tons', ideal: 'FMCG & electronics', ratePerKm: 52 },
  { name: '20FT Container', cap: '18 Tons', ideal: 'Intercity factory freight', ratePerKm: 64 },
  { name: '32FT Multi-Axle', cap: '28 Tons', ideal: 'Bulk industrial & auto', ratePerKm: 82 },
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
      <section id="services" className="py-20 bg-[#f4f7fb]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-extrabold uppercase tracking-widest text-brand">Why K3 Rides</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 mt-2">
              Built for Modern Freight &amp; Fleet Operations
            </h2>
            <p className="text-slate-600 mt-3 text-sm sm:text-base">
              Everything shippers, fleet owners, and dispatch administrators need on one unified MERN logistics platform.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: ShieldCheck,
                color: 'bg-brand-soft text-brand group-hover-brand-gradient',
                title: '100% Verified Drivers & RCs',
                desc: 'Every driver completes Aadhaar, Driving License, and vehicle RC inspection inside our Admin KYC console before dispatch.',
              },
              {
                icon: Navigation,
                color: 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
                title: 'Live GPS Corridor Tracking',
                desc: 'Real-time truck telemetry across major expressways with automated arrival alerts and route status governance.',
              },
              {
                icon: BarChart3,
                color: 'bg-purple-50 text-purple-700 group-hover:bg-purple-600 group-hover:text-white',
                title: 'Transparent Ledger & Dues',
                desc: 'Instant commission calculation, automated wallet settlement logs, and GST-ready shipper billing summaries.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="group card-interactive hover:border-brand-soft p-7">
                  <div className={`w-12 h-12 rounded-2xl ${item.color} flex items-center justify-center mb-5 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-3 shadow-sm`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">{item.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 bg-white border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="text-center max-w-xl mx-auto mb-12">
            <p className="text-xs font-extrabold uppercase tracking-widest text-brand">Simple Flow</p>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 mt-2">
              Book Cargo in 3 Easy Steps
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { step: '01', title: 'Choose Your Truck', desc: 'Pick the right body type and payload capacity from our fleet below.' },
              { step: '02', title: 'Post Route & Cargo', desc: 'Enter pickup, drop city, and contact details to get an instant fare estimate.' },
              { step: '03', title: 'Verified Dispatch & GPS', desc: 'Our admin team assigns a KYC-verified driver and shares live tracking updates.' },
            ].map((item) => (
              <div key={item.step} className="relative p-6 rounded-2xl bg-slate-50 border border-slate-200/70 hover:bg-blue-50/40 hover:border-blue-200 transition-all group">
                <span className="inline-block text-3xl font-extrabold text-brand/25 group-hover:text-brand transition-colors">
                  {item.step}
                </span>
                <h3 className="font-extrabold text-slate-900 mt-2 text-lg">{item.title}</h3>
                <p className="text-sm text-slate-600 mt-1.5">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Fleet Selector */}
      <section id="fleet" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-brand">Interactive Fleet</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 mt-2">
                Click a Truck to Pre-Select It
              </h2>
            </div>
            <a href="#book-load" className="group text-sm font-bold text-brand inline-flex items-center gap-1">
              Jump to Booking Form <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {fleetOptions.map((truck) => {
              const selected = form.vehicleType === truck.name;
              return (
                <button
                  key={truck.name}
                  type="button"
                  onClick={() => selectTruckAndScroll(truck.name)}
                  className={`group text-left rounded-3xl p-6 border-2 transition-all duration-300 hover:-translate-y-1.5 active:scale-[0.97] ${
                    selected
                      ? 'border-brand-soft bg-brand-soft shadow-lg shadow-brand'
                      : 'border-slate-200 bg-slate-50/60 hover:border-brand-soft hover:bg-white hover:shadow-xl'
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 ${
                        selected ? 'bg-brand-gradient text-white' : 'bg-brand-gradient text-white'
                      }`}
                    >
                      <Truck className="w-6 h-6" />
                    </div>
                    {selected && (
                      <span className="w-6 h-6 rounded-full bg-brand-gradient text-white flex items-center justify-center animate-modal-pop">
                        <Check className="w-3.5 h-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-base">{truck.name}</h3>
                  <p className="text-xs font-bold text-brand mt-1">Capacity: {truck.cap}</p>
                  <p className="text-xs text-slate-500 mt-2">{truck.ideal}</p>
                  <p className="text-[11px] font-bold text-slate-700 mt-4 pt-3 border-t border-slate-200/70 inline-flex items-center gap-1 group-hover:text-brand">
                    {selected ? 'Selected' : 'Select truck'}
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Subscription Plans */}
      {summary?.subscriptions?.length > 0 && (
        <section id="plans" className="py-20 bg-[#f4f7fb]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-xs font-extrabold uppercase tracking-widest text-brand">Memberships</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 mt-2">
                Simple Pricing for Drivers &amp; Shippers
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {summary.subscriptions.map((plan) => (
                <div
                  key={plan._id}
                  className={`rounded-3xl p-7 border flex flex-col transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl ${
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
                          plan.badge === 'Popular' ? 'bg-emerald-400/20 text-emerald-300' : 'bg-brand-soft text-brand'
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
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Book a Load Form */}
      <section id="book-load" className="py-20 bg-white scroll-mt-16">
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
                    onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                    className="w-full h-11 px-3 input-friendly"
                  >
                    {fleetOptions.map((f) => (
                      <option key={f.name}>{f.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Load Weight (Tons)</label>
                  <input
                    type="number"
                    min="1"
                    max="40"
                    value={form.loadWeightTons}
                    onChange={(e) => setForm({ ...form, loadWeightTons: e.target.value })}
                    className="w-full h-11 px-3.5 input-friendly"
                  />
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
