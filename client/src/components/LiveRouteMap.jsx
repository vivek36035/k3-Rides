import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Play, Pause, Navigation, Radio, Gauge, Clock, MapPin, AlertTriangle } from 'lucide-react';
import { fetchHighwayRoute } from '../utils/geo';
import { useToast } from './Toast';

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
  const { showToast } = useToast();
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const truckMarkerRef = useRef(null);
  const routeLineRef = useRef(null);
  const routePointsRef = useRef([]);
  const prevGpsRef = useRef(false);

  const [routeMeta, setRouteMeta] = useState({ distanceKm: trip?.distanceKm || 320, durationMin: 260, ready: false, start: null, end: null });
  const [demoMode, setDemoMode] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [fast, setFast] = useState(false);
  const [progressIdx, setProgressIdx] = useState(0);

  const hasRealDriverGps =
    Boolean(trip?.driver?.gpsLive) &&
    trip?.driver?.gpsCoords?.lat != null &&
    trip?.driver?.gpsCoords?.lng != null;

  useEffect(() => {
    if (hasRealDriverGps) {
      setDemoMode(false);
    } else if (prevGpsRef.current && !demoMode) {
      showToast('Driver turned off live GPS sharing.', 'info');
    }
    prevGpsRef.current = hasRealDriverGps;
  }, [hasRealDriverGps]);

  function handleSwitchToRealGps() {
    setDemoMode(false);
    if (!trip?.driver) {
      showToast('No driver assigned yet. Live GPS will appear after a driver accepts.', 'info');
    } else if (!hasRealDriverGps) {
      showToast(`${trip.driver.name || 'Driver'} has GPS turned off right now.`, 'info');
    }
  }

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
    setTimeout(() => map.invalidateSize(), 250);

    let cancelled = false;
    fetchHighwayRoute(trip.origin, trip.destination).then((res) => {
      if (cancelled || !mapRef.current) return;

      // Normalize polyline to ~100 smooth animation steps so short routes never blink 0% <-> 100%
      const rawPts = Array.isArray(res.points) && res.points.length ? res.points : [res.start, res.end];
      let animPts = rawPts;
      if (rawPts.length > 140) {
        const step = rawPts.length / 140;
        animPts = Array.from({ length: 141 }, (_, i) => rawPts[Math.min(rawPts.length - 1, Math.floor(i * step))]);
      } else if (rawPts.length >= 2 && rawPts.length < 60) {
        const targetSteps = 80;
        animPts = [];
        for (let i = 0; i <= targetSteps; i++) {
          const pos = (i / targetSteps) * (rawPts.length - 1);
          const idx = Math.floor(pos);
          const frac = pos - idx;
          const p1 = rawPts[idx];
          const p2 = rawPts[Math.min(rawPts.length - 1, idx + 1)];
          animPts.push([p1[0] + (p2[0] - p1[0]) * frac, p1[1] + (p2[1] - p1[1]) * frac]);
        }
      }
      // Guarantee animation points always travel Pickup (res.start) -> Drop (res.end)
      if (animPts.length >= 2 && res.start && res.end) {
        const dist = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
        if (dist(animPts[0], res.end) < dist(animPts[0], res.start)) {
          animPts = [...animPts].reverse();
        }
      }
      routePointsRef.current = animPts;

      // Draw route shadow + Swiggy-style green road line after pickup (purple before pickup)
      const isPickedUp = trip.status === 'live' || trip.status === 'completed';
      L.polyline(rawPts, { color: isPickedUp ? '#064e3b' : '#1e1b4b', weight: 8, opacity: 0.18 }).addTo(map);
      routeLineRef.current = L.polyline(rawPts, {
        color: isPickedUp ? '#10b981' : '#5b4bff',
        weight: 5,
        opacity: 0.95,
      }).addTo(map);

      // Origin & Destination Pins
      L.marker(res.start, { icon: createPinIcon(`Pickup: ${trip.origin.split(',')[0]}`, '#059669') }).addTo(map);
      L.marker(res.end, { icon: createPinIcon(`Drop: ${trip.destination.split(',')[0]}`, '#7c3aed') }).addTo(map);

      const initialTruckPos =
        trip.status === 'completed'
          ? res.end
          : hasRealDriverGps
          ? [trip.driver.gpsCoords.lat, trip.driver.gpsCoords.lng]
          : res.start;

      const marker = L.marker(initialTruckPos, { icon: createTruckIcon(), zIndexOffset: 500 }).addTo(map);
      truckMarkerRef.current = marker;

      const bounds = L.latLngBounds(
        hasRealDriverGps
          ? [res.start, res.end, [trip.driver.gpsCoords.lat, trip.driver.gpsCoords.lng], ...rawPts]
          : [res.start, res.end, ...rawPts]
      );
      map.fitBounds(bounds, { padding: [46, 46] });

      setProgressIdx(trip.status === 'completed' ? animPts.length - 1 : 0);
      setRouteMeta({
        distanceKm: res.distanceKm || trip.distanceKm || 320,
        durationMin: res.durationMin || Math.round(((res.distanceKm || trip.distanceKm || 320) / 62) * 60),
        ready: true,
        start: res.start,
        end: res.end,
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
    if (pts.length < 2) return;

    const intervalMs = fast ? 120 : 280;
    const id = setInterval(() => {
      setProgressIdx((prev) => {
        const next = prev + 1;
        if (next >= pts.length) {
          setPlaying(false);
          return pts.length - 1;
        }
        if (truckMarkerRef.current && pts[next]) {
          truckMarkerRef.current.setLatLng(pts[next]);
        }
        return next;
      });
    }, intervalMs);

    return () => clearInterval(id);
  }, [routeMeta.ready, demoMode, playing, fast, trip?.status]);

  // Update route line to green immediately when trip moves from pending -> live (after pickup)
  useEffect(() => {
    if (!routeLineRef.current) return;
    const isPickedUp = trip?.status === 'live' || trip?.status === 'completed';
    routeLineRef.current.setStyle({
      color: isPickedUp ? '#10b981' : '#5b4bff',
    });
  }, [trip?.status]);

  // Snap to real GPS coordinates when Real GPS mode is active (including right after route finishes loading)
  useEffect(() => {
    if (!routeMeta.ready || demoMode || !truckMarkerRef.current) return;
    if (hasRealDriverGps) {
      const pos = [trip.driver.gpsCoords.lat, trip.driver.gpsCoords.lng];
      truckMarkerRef.current.setLatLng(pos);
      mapRef.current?.panTo(pos, { animate: true });
    } else if (trip?.status !== 'completed' && routeMeta.start) {
      truckMarkerRef.current.setLatLng(routeMeta.start);
    }
  }, [routeMeta.ready, routeMeta.start, demoMode, hasRealDriverGps, trip?.status, trip?.driver?.gpsCoords?.lat, trip?.driver?.gpsCoords?.lng]);

  function haversineKm(a, b) {
    if (!a || !b) return 0;
    const toRad = (d) => (d * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(b[0] - a[0]);
    const dLon = toRad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  const totalPts = Math.max(1, routePointsRef.current.length - 1);
  let pct = 0;
  let remainingKm = routeMeta.distanceKm;
  let headingToPickup = false;

  if (trip?.status === 'completed') {
    pct = 100;
    remainingKm = 0;
  } else if (!demoMode && hasRealDriverGps && trip?.status === 'pending' && routeMeta.start) {
    headingToPickup = true;
    const livePos = [trip.driver.gpsCoords.lat, trip.driver.gpsCoords.lng];
    remainingKm = Math.round(haversineKm(livePos, routeMeta.start) * 1.2);
    pct = 0;
  } else if (!demoMode && hasRealDriverGps && routeMeta.end) {
    const livePos = [trip.driver.gpsCoords.lat, trip.driver.gpsCoords.lng];
    remainingKm = Math.round(haversineKm(livePos, routeMeta.end) * 1.2);
    const total = Math.max(1, routeMeta.distanceKm);
    pct = Math.max(0, Math.min(99, Math.round(((total - remainingKm) / total) * 100)));
  } else if (demoMode) {
    pct = Math.min(100, Math.round((progressIdx / totalPts) * 100));
    remainingKm = Math.max(0, Math.round(routeMeta.distanceKm * (1 - pct / 100)));
  }

  const remainingMin = headingToPickup
    ? Math.max(0, Math.round((remainingKm / 45) * 60))
    : Math.max(0, Math.round(routeMeta.durationMin * (1 - pct / 100)));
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
              onClick={() => {
                setDemoMode(true);
                setProgressIdx(0);
                setPlaying(true);
                if (truckMarkerRef.current && routePointsRef.current[0]) {
                  truckMarkerRef.current.setLatLng(routePointsRef.current[0]);
                }
              }}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                demoMode ? 'bg-brand-gradient text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              Demo Truck
            </button>
            <button
              type="button"
              onClick={handleSwitchToRealGps}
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
                onClick={() => {
                  const pts = routePointsRef.current;
                  if (!playing && pts.length > 1 && progressIdx >= pts.length - 1) {
                    setProgressIdx(0);
                    truckMarkerRef.current?.setLatLng(pts[0]);
                  }
                  setPlaying((v) => !v);
                }}
                className="btn-press w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center"
                title={playing ? 'Pause simulation' : 'Play simulation'}
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Notice Banner when Real GPS is selected but driver GPS is OFF */}
      {!demoMode && !hasRealDriverGps && trip?.status !== 'completed' && trip?.status !== 'cancelled' && (
        <div className="px-5 sm:px-6 py-2.5 bg-amber-50 border-b border-amber-200/80 flex items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {!trip?.driver
                ? 'No driver assigned yet — live GPS will activate once a driver accepts this load.'
                : `${trip.driver.name || 'Driver'} has turned off Live GPS. Waiting for driver to enable GPS sharing.`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDemoMode(true)}
            className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-200/70 hover:bg-amber-200 text-amber-950 font-bold text-[11px] transition"
          >
            Watch Demo
          </button>
        </div>
      )}

      {/* Leaflet Map Canvas */}
      <div ref={mapElRef} className="w-full h-[310px] sm:h-[360px] z-10" />

      {/* Swiggy-style Bottom Telemetry Strip */}
      <div className="px-5 sm:px-6 py-4 bg-slate-50/80 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
            <MapPin className="w-4 h-4 text-brand" />
            {headingToPickup
              ? `${remainingKm} km away from Pickup`
              : `${remainingKm} km remaining`}
          </span>
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
            <Clock className="w-4 h-4 text-orange-500" />
            {trip?.status === 'completed'
              ? 'ETA: Arrived'
              : headingToPickup
              ? `Pickup ETA: ${etaHours}h ${etaMins}m`
              : `ETA: ${etaHours}h ${etaMins}m`}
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
