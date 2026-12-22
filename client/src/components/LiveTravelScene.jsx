import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  Sun,
  Sunset,
  Moon,
  Gauge,
  MapPin,
  ShieldCheck,
  Navigation,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const ROUTES = [
  { id: 'mumpun', from: 'Mumbai', to: 'Pune', km: 152, eta: '2h 15m', speed: 72, load: '20FT Container' },
  { id: 'deljai', from: 'Delhi NCR', to: 'Jaipur', km: 280, eta: '4h 10m', speed: 68, load: '17FT Closed Truck' },
  { id: 'cheben', from: 'Chennai', to: 'Bengaluru', km: 346, eta: '5h 20m', speed: 74, load: '32FT Multi-Axle' },
];

const MOODS = {
  sunset: {
    label: 'Sunset',
    sky: 'linear-gradient(180deg, #2e1065 0%, #7e22ce 28%, #ec4899 58%, #fb923c 88%, #fde68a 100%)',
    orbColor: 'bg-gradient-to-br from-amber-200 via-orange-300 to-pink-400',
    orbGlow: '0 0 80px 28px rgba(251, 146, 60, 0.45)',
    orbPos: 'top-[42%] right-[16%]',
    mountainFar: '#4c1d95',
    mountainMid: '#3b0764',
    hillColor: '#1e1b4b',
    headlightOpacity: 0.72,
    showStars: true,
    icon: Sunset,
  },
  day: {
    label: 'Day',
    sky: 'linear-gradient(180deg, #0284c7 0%, #38bdf8 46%, #bae6fd 82%, #fef9c3 100%)',
    orbColor: 'bg-gradient-to-br from-yellow-100 to-amber-300',
    orbGlow: '0 0 70px 24px rgba(253, 224, 71, 0.5)',
    orbPos: 'top-[14%] right-[18%]',
    mountainFar: '#60a5fa',
    mountainMid: '#34d399',
    hillColor: '#059669',
    headlightOpacity: 0.08,
    showStars: false,
    icon: Sun,
  },
  night: {
    label: 'Night',
    sky: 'linear-gradient(180deg, #06091f 0%, #111842 48%, #1e1b4b 82%, #312e81 100%)',
    orbColor: 'bg-gradient-to-br from-slate-100 to-indigo-100',
    orbGlow: '0 0 60px 20px rgba(199, 210, 254, 0.42)',
    orbPos: 'top-[16%] right-[16%]',
    mountainFar: '#1e1b4b',
    mountainMid: '#17153a',
    hillColor: '#0f172a',
    headlightOpacity: 0.95,
    showStars: true,
    icon: Moon,
  },
};

export default function LiveTravelScene() {
  const [playing, setPlaying] = useState(true);
  const [fast, setFast] = useState(false);
  const [moodKey, setMoodKey] = useState('sunset');
  const [routeIdx, setRouteIdx] = useState(0);
  const [progress, setProgress] = useState(34);

  const mood = MOODS[moodKey];
  const route = ROUTES[routeIdx];

  useEffect(() => {
    if (!playing) return;
    const step = fast ? 1.15 : 0.48;
    const id = setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : Number((prev + step).toFixed(1))));
    }, 90);
    return () => clearInterval(id);
  }, [playing, fast]);

  const coveredKm = Math.round((route.km * progress) / 100);
  const displaySpeed = playing ? (fast ? route.speed + 24 : route.speed) : 0;

  return (
    <section className="py-16 sm:py-20 px-5 sm:px-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7 animate-fade-in-up">
        <div>
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-brand-soft text-brand text-xs font-extrabold">
            <span className="pulse-dot text-emerald-500" />
            Live Animated Journey Preview
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 mt-3">
            Watch K3 Rides Travel Across India
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5 max-w-2xl">
            Pick a highway route, switch day/sunset/night mode, or speed up the journey — smooth interactive motion with zero heavy video buffering.
          </p>
        </div>

        {/* Route Selector Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {ROUTES.map((r, idx) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setRouteIdx(idx);
                setProgress(12);
              }}
              className={`btn-press px-4 py-2 rounded-2xl text-xs font-extrabold transition-all border ${
                idx === routeIdx
                  ? 'bg-brand-gradient text-white border-transparent shadow-brand'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-brand-soft hover:text-brand'
              }`}
            >
              {r.from} → {r.to}
            </button>
          ))}
        </div>
      </div>

      {/* Main Animated Video Stage */}
      <div
        className={`relative rounded-[28px] overflow-hidden border border-white/60 shadow-2xl shadow-indigo-950/20 ${
          !playing ? 'scene-paused' : ''
        } ${fast ? 'scene-fast' : ''}`}
      >
        {/* Dynamic Sky Backdrop */}
        <div
          className="relative h-[340px] sm:h-[420px] w-full overflow-hidden transition-all duration-700"
          style={{ background: mood.sky }}
        >
          {/* Twinkling Stars */}
          {mood.showStars && (
            <div className="absolute inset-0 pointer-events-none">
              {[
                ['8%', '14%', '0s'],
                ['22%', '9%', '0.8s'],
                ['37%', '20%', '1.4s'],
                ['52%', '11%', '0.4s'],
                ['68%', '18%', '1.9s'],
                ['84%', '8%', '1.1s'],
                ['92%', '24%', '0.2s'],
                ['15%', '28%', '1.6s'],
                ['61%', '26%', '0.7s'],
              ].map(([left, top, delay], i) => (
                <span
                  key={i}
                  className="scene-star absolute w-1.5 h-1.5 rounded-full bg-white"
                  style={{ left, top, animationDelay: delay }}
                />
              ))}
            </div>
          )}

          {/* Glowing Sun / Moon */}
          <div
            className={`absolute w-20 h-20 sm:w-28 sm:h-28 rounded-full ${mood.orbColor} transition-all duration-700 ${mood.orbPos}`}
            style={{ boxShadow: mood.orbGlow }}
          />

          {/* Parallax Clouds */}
          <div className="scene-layer-clouds absolute top-6 left-0 w-[200%] h-28 flex items-start pointer-events-none opacity-80">
            {[0, 1].map((dup) => (
              <div key={dup} className="w-1/2 relative h-full">
                <div className="absolute top-3 left-[8%] w-28 h-8 rounded-full bg-white/40 blur-[1px]" />
                <div className="absolute top-1 left-[11%] w-16 h-10 rounded-full bg-white/45 blur-[1px]" />
                <div className="absolute top-12 left-[42%] w-36 h-8 rounded-full bg-white/30 blur-[1px]" />
                <div className="absolute top-5 left-[74%] w-24 h-7 rounded-full bg-white/35 blur-[1px]" />
              </div>
            ))}
          </div>

          {/* Far Mountain Range */}
          <div className="scene-layer-far absolute bottom-[106px] left-0 w-[200%] h-36 flex pointer-events-none">
            {[0, 1].map((dup) => (
              <svg key={dup} viewBox="0 0 1200 160" preserveAspectRatio="none" className="w-1/2 h-full">
                <path
                  d="M0 160 L0 110 L140 50 L290 105 L440 32 L620 96 L790 42 L950 98 L1090 54 L1200 110 L1200 160 Z"
                  fill={mood.mountainFar}
                  opacity="0.82"
                  className="transition-colors duration-700"
                />
              </svg>
            ))}
          </div>

          {/* Mid Rolling Hills + Wind Turbines */}
          <div className="scene-layer-mid absolute bottom-[88px] left-0 w-[200%] h-28 flex pointer-events-none">
            {[0, 1].map((dup) => (
              <svg key={dup} viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-1/2 h-full">
                <path
                  d="M0 120 L0 80 Q150 30 300 72 T600 62 T900 76 T1200 68 L1200 120 Z"
                  fill={mood.mountainMid}
                  className="transition-colors duration-700"
                />
                {/* Distant city silhouette */}
                <g fill={mood.hillColor} opacity="0.55">
                  <rect x="460" y="34" width="22" height="55" rx="2" />
                  <rect x="488" y="20" width="28" height="69" rx="2" />
                  <rect x="522" y="42" width="18" height="47" rx="2" />
                  <rect x="546" y="28" width="26" height="61" rx="2" />
                  <rect x="960" y="36" width="20" height="52" rx="2" />
                  <rect x="986" y="18" width="30" height="70" rx="2" />
                </g>
                {/* Wind Turbine */}
                <g transform="translate(220, 22)">
                  <rect x="-2" y="0" width="4" height="58" fill="#e2e8f0" opacity="0.85" />
                  <g className="scene-blade">
                    <line x1="0" y1="0" x2="0" y2="-28" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
                    <line x1="0" y1="0" x2="24" y2="14" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
                    <line x1="0" y1="0" x2="-24" y2="14" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
                    <circle cx="0" cy="0" r="3.5" fill="#fff" />
                  </g>
                </g>
              </svg>
            ))}
          </div>

          {/* Near Roadside Trees & Highway Lamps */}
          <div className="scene-layer-trees absolute bottom-[86px] left-0 w-[200%] h-24 flex pointer-events-none">
            {[0, 1].map((dup) => (
              <svg key={dup} viewBox="0 0 1200 100" preserveAspectRatio="none" className="w-1/2 h-full">
                {[60, 190, 340, 510, 680, 820, 990, 1120].map((x, idx) => (
                  <g key={idx} transform={`translate(${x}, 24)`}>
                    <rect x="-4" y="42" width="8" height="36" rx="2" fill="#3f2722" />
                    <circle cx="0" cy="30" r={idx % 2 === 0 ? 24 : 20} fill={moodKey === 'day' ? '#16a34a' : '#0f766e'} />
                    <circle cx="-10" cy="38" r="14" fill={moodKey === 'day' ? '#22c55e' : '#115e59'} />
                  </g>
                ))}
                {/* Highway Lamp Posts */}
                {[260, 600, 920].map((x) => (
                  <g key={`l-${x}`} transform={`translate(${x}, 0)`}>
                    <rect x="-2" y="18" width="4" height="82" fill="#475569" />
                    <path d="M0 18 Q10 10 22 14" stroke="#475569" strokeWidth="4" fill="none" />
                    <circle cx="22" cy="16" r="5" fill="#fde68a" opacity={moodKey === 'day' ? 0.25 : 0.95} />
                  </g>
                ))}
              </svg>
            ))}
          </div>

          {/* Expressway Asphalt Road */}
          <div className="absolute bottom-0 inset-x-0 h-[92px] bg-gradient-to-b from-[#1f2937] via-[#111827] to-[#0b0f19] border-t-4 border-emerald-400/70">
            {/* Road shoulder edge line */}
            <div className="h-1 bg-white/30 mt-2" />
            {/* Animated dashed highway center line */}
            <div className="scene-road-dashes h-2 w-full mt-7" />
            {/* Subtle bottom guardrail */}
            <div className="h-1 bg-amber-400/50 mt-7" />
          </div>

          {/* Speed Streak Lines */}
          <div className="absolute bottom-[120px] left-[28%] pointer-events-none">
            <span className="scene-speed-line absolute top-0 left-0 w-24 h-0.5 rounded-full bg-white/60" />
            <span className="scene-speed-line absolute top-6 left-8 w-32 h-0.5 rounded-full bg-cyan-200/50" style={{ animationDelay: '0.4s' }} />
            <span className="scene-speed-line absolute top-12 left-4 w-20 h-0.5 rounded-full bg-amber-200/50" style={{ animationDelay: '0.8s' }} />
          </div>

          {/* THE K3 RIDES ANIMATED FREIGHT TRUCK */}
          <div className="absolute bottom-[36px] left-1/2 -translate-x-1/2 sm:left-[44%] sm:-translate-x-1/2 w-[300px] sm:w-[370px] pointer-events-none">
            {/* Ground shadow */}
            <div className="absolute -bottom-2 left-4 right-8 h-5 rounded-full bg-black/55 blur-md" />

            <svg viewBox="0 0 420 155" className="w-full h-auto overflow-visible">
              {/* Glowing Headlight Cone */}
              <polygon
                points="386,92 540,60 540,138 386,112"
                fill="url(#headlightBeam)"
                opacity={mood.headlightOpacity}
                className="transition-opacity duration-700"
              />
              <defs>
                <linearGradient id="headlightBeam" x1="0%" y1="50%" x2="100%" y2="50%">
                  <stop offset="0%" stopColor="#fef08a" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="k3Container" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#5b4bff" />
                  <stop offset="55%" stopColor="#7c3aed" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
                <linearGradient id="cabGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#f8fafc" />
                  <stop offset="100%" stopColor="#cbd5e1" />
                </linearGradient>
              </defs>

              <g className="scene-truck-body">
                {/* Chassis */}
                <rect x="26" y="106" width="356" height="14" rx="4" fill="#1e293b" />
                {/* Tail Light Glow */}
                <circle cx="24" cy="108" r="5" fill="#fb7185" />

                {/* Main Cargo Container */}
                <rect x="24" y="20" width="268" height="90" rx="10" fill="url(#k3Container)" />
                {/* Container vertical ribs */}
                {[60, 96, 132, 168, 204, 240].map((x) => (
                  <line key={x} x1={x} y1="24" x2={x} y2="106" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
                ))}
                {/* Top accent stripe */}
                <rect x="24" y="20" width="268" height="10" rx="6" fill="rgba(255,255,255,0.22)" />
                {/* Bottom orange stripe */}
                <rect x="24" y="96" width="268" height="8" fill="#ff6b35" />

                {/* K3 RIDES Branding on Truck Side */}
                <text
                  x="156"
                  y="66"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="900"
                  fontStyle="italic"
                  fontSize="30"
                  letterSpacing="-1"
                >
                  K3 RIDES
                </text>
                <text
                  x="156"
                  y="84"
                  textAnchor="middle"
                  fill="rgba(255,255,255,0.88)"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="700"
                  fontSize="10"
                  letterSpacing="2.2"
                >
                  EXPRESS CARGO
                </text>

                {/* Hitch connector */}
                <rect x="292" y="92" width="14" height="16" fill="#0f172a" />

                {/* Truck Cabin */}
                <path
                  d="M302 42 L352 42 Q370 42 378 62 L386 84 L386 112 L302 112 Z"
                  fill="url(#cabGrad)"
                />
                {/* Windshield */}
                <path
                  d="M332 50 L356 50 Q368 50 374 68 L332 68 Z"
                  fill="#0f172a"
                />
                <path
                  d="M336 53 L350 53 L342 66 L335 66 Z"
                  fill="rgba(255,255,255,0.25)"
                />
                {/* Cab Door Stripe */}
                <rect x="302" y="88" width="84" height="7" fill="#ff6b35" />
                {/* Side Door Window */}
                <rect x="310" y="50" width="18" height="18" rx="3" fill="#1e293b" />
                {/* LED Headlight */}
                <rect x="378" y="92" width="10" height="8" rx="2" fill="#fef08a" />
                {/* Front Bumper */}
                <rect x="374" y="106" width="16" height="12" rx="3" fill="#334155" />
                {/* Roof GPS Beacon */}
                <circle cx="332" cy="39" r="4" fill="#10b981" />
              </g>

              {/* Spinning Wheels */}
              {[76, 128, 250, 348].map((cx) => (
                <g key={cx} className="scene-wheel">
                  <circle cx={cx} cy="122" r="21" fill="#0f172a" />
                  <circle cx={cx} cy="122" r="13" fill="#475569" />
                  <circle cx={cx} cy="122" r="8" fill="#e2e8f0" />
                  <line x1={cx - 8} y1="122" x2={cx + 8} y2="122" stroke="#1e293b" strokeWidth="2.5" />
                  <line x1={cx} y1="114" x2={cx} y2="130" stroke="#1e293b" strokeWidth="2.5" />
                  <circle cx={cx} cy="122" r="3" fill="#5b4bff" />
                </g>
              ))}
            </svg>
          </div>

          {/* TOP-LEFT LIVE TELEMETRY HUD */}
          <div className="absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-3">
            <div className="glass-panel rounded-2xl px-4 py-2.5 shadow-lg border border-white/60 flex items-center gap-3">
              <span className="pulse-dot text-emerald-500" />
              <div className="leading-tight">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-brand flex items-center gap-1">
                  <Navigation className="w-3 h-3" /> {route.from} → {route.to}
                </p>
                <p className="text-xs font-bold text-slate-800 mt-0.5 flex items-center gap-2">
                  <span>{route.load}</span>
                  <span className="text-slate-300">•</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified
                  </span>
                </p>
              </div>
            </div>

            {/* TOP-RIGHT MOOD + PLAYBACK CONTROLS */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="glass-panel rounded-full p-1 border border-white/60 shadow-lg flex items-center gap-1">
                {Object.entries(MOODS).map(([key, cfg]) => {
                  const Icon = cfg.icon;
                  const active = moodKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMoodKey(key)}
                      title={`${cfg.label} view`}
                      className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-all ${
                        active
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-white/70'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{cfg.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setFast((v) => !v)}
                className={`btn-press h-9 px-3 rounded-full text-xs font-extrabold shadow-lg border transition-all ${
                  fast
                    ? 'bg-orange-500 text-white border-orange-400'
                    : 'glass-panel text-slate-800 border-white/60'
                }`}
                title="Toggle 2x speed"
              >
                {fast ? '2×' : '1×'}
              </button>

              <button
                type="button"
                onClick={() => setPlaying((v) => !v)}
                className="btn-press h-9 w-9 rounded-full bg-white text-slate-900 shadow-lg flex items-center justify-center hover:text-brand"
                aria-label={playing ? 'Pause animation' : 'Play animation'}
                title={playing ? 'Pause journey' : 'Resume journey'}
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Interactive Route Progress Bar */}
        <div className="bg-white px-5 sm:px-7 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-t border-slate-100">
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-brand" /> {route.from}
              </span>
              <span className="text-slate-500 font-semibold tabular-nums">
                {coveredKm} / {route.km} km ({Math.round(progress)}%)
              </span>
              <span className="inline-flex items-center gap-1">
                {route.to} <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              </span>
            </div>
            <div className="relative h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-brand-gradient rounded-full transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-5 shrink-0 text-xs">
            <div className="inline-flex items-center gap-1.5 font-bold text-slate-700">
              <Gauge className="w-4 h-4 text-brand" />
              <span className="tabular-nums">{displaySpeed} km/h</span>
            </div>
            <div className="inline-flex items-center gap-1.5 font-bold text-slate-700">
              <Clock className="w-4 h-4 text-orange-500" />
              <span>ETA {route.eta}</span>
            </div>
            <Link
              to="/track?code=K3-LD-2026-1041"
              className="btn-press btn-shine inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-gradient text-white font-extrabold shadow-brand"
            >
              Track Live Load <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
