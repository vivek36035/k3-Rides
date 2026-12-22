import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Play, Pause, Navigation, Radio, Gauge, Clock, MapPin } from 'lucide-react';
import { fetchHighwayRoute } from '../utils/geo';

function createPinIcon(label, bgGradient) {
  return L.divIcon({
    className: '',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
      <div style="background:${bgGradient};color:#fff;font-weight:800;font-size:10px;padding:4px 9px;border-radius:999px;box-shadow:0 6px 16px rgba(15,23,42,0.28);white-space:nowrap;border:2px solid #fff;">${label}</div>
      <div style="width:10px;height:10px;border-radius:999px;background:#fff;border:3px solid #1e1b4b;margin-top:2px;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function createTruckIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="position:relative;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;">
      <div style="position:absolute;width:48px;height:48px;border-radius:999px;background:rgba(91,75,255,0.22);animation:pulseRing 1.8s infinite;"></div>
      <div style="width:38px;height:38px;border-radius:14px;background:linear-gradient(135deg,#5b4bff,#ec4899);color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(91,75,255,0.45);border:2.5px solid #fff;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
          <path d="M15 18H9"/>
          <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/>
          <circle cx="17" cy="18" r="2"/>
          <circle cx="7" cy="18" r="2"/>
        </svg>
      </div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export default function LiveRouteMap({ trip }) {
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const truckMarkerRef = useRef(null);
  const routePointsRef = useRef([]);

  const [routeMeta, setRouteMeta] = useState({ distanceKm: trip?.distanceKm || 320, durationMin: 260, ready: false });
  const [demoMode, setDemoMode] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [fast, setFast] = useState(false);
  const [progressIdx, setProgressIdx] = useState(0);

  const hasRealDriverGps =
    Boolean(trip?.driver?.gpsLive) &&
    trip?.driver?.gpsCoords?.lat != null &&
    trip?.driver?.gpsCoords?.lng != null;

  // Initialize Leaflet map and fetch highway route
  useEffect(() => {
    if (!mapElRef.current || !trip) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(mapElRef.current, {
      zoomControl: true,
      scrollWheelZoom: false,
    }).setView([19.076, 73.5], 7);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    mapRef.current = map;

    let cancelled = false;
    fetchHighwayRoute(trip.origin, trip.destination).then((res) => {
      if (cancelled || !mapRef.current) return;
      routePointsRef.current = res.points;

      // Draw route shadow + vibrant gradient-like polyline
      L.polyline(res.points, { color: '#1e1b4b', weight: 7, opacity: 0.16 }).addTo(map);
      L.polyline(res.points, { color: '#5b4bff', weight: 4.5, opacity: 0.92 }).addTo(map);

      // Origin & Destination Pins
      L.marker(res.start, { icon: createPinIcon(`Pickup: ${trip.origin.split(',')[0]}`, '#059669') }).addTo(map);
      L.marker(res.end, { icon: createPinIcon(`Drop: ${trip.destination.split(',')[0]}`, '#7c3aed') }).addTo(map);

      const initialTruckPos =
        trip.status === 'completed'
          ? res.end
          : !demoMode && hasRealDriverGps
          ? [trip.driver.gpsCoords.lat, trip.driver.gpsCoords.lng]
          : res.points[Math.min(Math.floor(res.points.length * 0.2), res.points.length - 1)];

      const marker = L.marker(initialTruckPos, { icon: createTruckIcon(), zIndexOffset: 500 }).addTo(map);
      truckMarkerRef.current = marker;

      const bounds = L.latLngBounds([res.start, res.end, ...res.points]);
      map.fitBounds(bounds, { padding: [46, 46] });

      setProgressIdx(trip.status === 'completed' ? res.points.length - 1 : Math.floor(res.points.length * 0.15));
      setRouteMeta({
        distanceKm: res.distanceKm || trip.distanceKm || 320,
        durationMin: res.durationMin || Math.round(((res.distanceKm || trip.distanceKm || 320) / 62) * 60),
        ready: true,
      });
    });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [trip?.bookingCode, trip?.origin, trip?.destination]);

  // Animate truck smoothly along the real highway route in Demo Mode
  useEffect(() => {
    if (!routeMeta.ready || !demoMode || !playing || trip?.status === 'completed' || trip?.status === 'cancelled') {
      return;
    }
    const pts = routePointsRef.current;
    if (!pts.length) return;

    const intervalMs = fast ? 65 : 150;
    const id = setInterval(() => {
      setProgressIdx((prev) => {
        const next = prev + 1 >= pts.length ? 0 : prev + 1;
        if (truckMarkerRef.current && pts[next]) {
          truckMarkerRef.current.setLatLng(pts[next]);
        }
        return next;
      });
    }, intervalMs);

    return () => clearInterval(id);
  }, [routeMeta.ready, demoMode, playing, fast, trip?.status]);

  // Snap to real GPS coordinates when Real GPS mode is active
  useEffect(() => {
    if (!demoMode && hasRealDriverGps && truckMarkerRef.current) {
      truckMarkerRef.current.setLatLng([trip.driver.gpsCoords.lat, trip.driver.gpsCoords.lng]);
    }
  }, [demoMode, hasRealDriverGps, trip?.driver?.gpsCoords?.lat, trip?.driver?.gpsCoords?.lng]);

  const totalPts = Math.max(1, routePointsRef.current.length - 1);
  const pct =
    trip?.status === 'completed'
      ? 100
      : demoMode
      ? Math.min(100, Math.round((progressIdx / totalPts) * 100))
      : 50;

  const remainingKm = Math.max(0, Math.round(routeMeta.distanceKm * (1 - pct / 100)));
  const remainingMin = Math.max(0, Math.round(routeMeta.durationMin * (1 - pct / 100)));
  const etaHours = Math.floor(remainingMin / 60);
  const etaMins = remainingMin % 60;
  const speed = trip?.status === 'completed' ? 0 : playing ? (fast ? 92 : 68) : 0;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl overflow-hidden print:hidden">
      {/* Map Top Controls Bar */}
      <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#f7f5ff] to-white">
        <div className="flex items-center gap-2.5">
          <span className="pulse-dot text-emerald-500" />
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-1.5">
              <Navigation className="w-4 h-4 text-brand" />
              Live Highway Map
            </h3>
            <p className="text-[11px] text-slate-500">
              {demoMode
                ? 'Demo Simulation active — truck glides along the real highway route'
                : hasRealDriverGps
                ? 'Connected to Driver live browser GPS'
                : 'Waiting for driver to turn on GPS Live'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Toggle Demo Mode vs Real GPS */}
          <div className="inline-flex p-1 rounded-xl bg-slate-100 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setDemoMode(true)}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                demoMode ? 'bg-brand-gradient text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              Demo Truck
            </button>
            <button
              type="button"
              onClick={() => setDemoMode(false)}
              className={`px-3 py-1.5 rounded-lg transition-all inline-flex items-center gap-1 ${
                !demoMode ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              <Radio className="w-3 h-3" /> Real GPS
            </button>
          </div>

          {demoMode && trip?.status !== 'completed' && (
            <>
              <button
                type="button"
                onClick={() => setFast((v) => !v)}
                className={`btn-press px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                  fast
                    ? 'bg-orange-500 text-white border-orange-400'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {fast ? '2×' : '1×'}
              </button>
              <button
                type="button"
                onClick={() => setPlaying((v) => !v)}
                className="btn-press w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center"
                title={playing ? 'Pause simulation' : 'Play simulation'}
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Leaflet Map Canvas */}
      <div ref={mapElRef} className="w-full h-[310px] sm:h-[360px] z-10" />

      {/* Swiggy-style Bottom Telemetry Strip */}
      <div className="px-5 sm:px-6 py-4 bg-slate-50/80 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
            <MapPin className="w-4 h-4 text-brand" />
            {remainingKm} km remaining
          </span>
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
            <Clock className="w-4 h-4 text-orange-500" />
            ETA: {trip?.status === 'completed' ? 'Arrived' : `${etaHours}h ${etaMins}m`}
          </span>
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
            <Gauge className="w-4 h-4 text-emerald-600" />
            {speed} km/h
          </span>
        </div>

        <div className="flex items-center gap-2.5 min-w-[180px]">
          <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
            <div className="h-full bg-brand-gradient transition-all duration-200" style={{ width: `${pct}%` }} />
          </div>
          <span className="font-extrabold text-brand tabular-nums">{pct}%</span>
        </div>
      </div>
    </div>
  );
}
