const CITY_COORDS = {
  mumbai: [19.076, 72.8777],
  pune: [18.5204, 73.8567],
  delhi: [28.6139, 77.209],
  'delhi ncr': [28.6139, 77.209],
  jaipur: [26.9124, 75.7873],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  chennai: [13.0827, 80.2707],
  hyderabad: [17.385, 78.4867],
  ahmedabad: [23.0225, 72.5714],
  surat: [21.1702, 72.8311],
  nashik: [19.9975, 73.7898],
  nagpur: [21.1458, 79.0882],
  indore: [22.7196, 75.8577],
  kolkata: [22.5726, 88.3639],
  chandigarh: [30.7333, 76.7794],
  ludhiana: [30.901, 75.8573],
  kanpur: [26.4499, 80.3319],
  kochi: [9.9312, 76.2673],
  kolhapur: [16.705, 74.2433],
  sangli: [16.8524, 74.5815],
  tasgaon: [17.0333, 74.6],
  satara: [17.6805, 74.0183],
  solapur: [17.6599, 75.9064],
  vadodara: [22.3072, 73.1812],
  rajkot: [22.3039, 70.8022],
  bhopal: [23.2599, 77.4126],
  lucknow: [26.8467, 80.9462],
  patna: [25.5941, 85.1376],
};

export async function geocodeCity(rawName) {
  const raw = String(rawName || '').trim();
  const pinMatch = raw.match(/\b(\d{6})\b/);
  const pin = pinMatch ? pinMatch[1] : '';
  const full = raw.replace(/\s*-\s*\d{6}$/, '').trim();
  const parts = full.split(',').map((p) => p.trim()).filter(Boolean);
  const firstClean = (parts[0] || '').toLowerCase();

  if (parts.length === 1 && CITY_COORDS[firstClean]) return CITY_COORDS[firstClean];

  // Build progressive candidates so rural villages (e.g., "Dongarsoni, Tasgaon, Sangli, Maharashtra")
  // resolve accurately instead of falling back to Mumbai
  const candidates = [];
  if (full) candidates.push(full);
  if (parts.length >= 3) {
    candidates.push([parts[0], parts[parts.length - 2], parts[parts.length - 1]].join(', '));
  }
  for (let i = 1; i < parts.length; i++) {
    const sub = parts.slice(i).join(', ');
    if (sub && parts.length - i >= 2) candidates.push(sub);
  }
  if (parts.length >= 2) candidates.push(parts[0]);
  const uniqueCandidates = [...new Set(candidates)];

  for (const candidate of uniqueCandidates) {
    try {
      const q = encodeURIComponent(`${candidate}, India`);
      const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=1&q=${q}`);
      const data = await resp.json();
      if (Array.isArray(data) && data[0]) {
        return [Number(data[0].lat), Number(data[0].lon)];
      }
    } catch {
      break;
    }
  }

  // Try PIN code directly if present
  if (pin) {
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=1&postalcode=${encodeURIComponent(pin)}`
      );
      const data = await resp.json();
      if (Array.isArray(data) && data[0]) {
        return [Number(data[0].lat), Number(data[0].lon)];
      }
    } catch {
      // ignore offline/rate errors
    }
  }

  // Offline/fallback: match ANY part (village, taluka, district) in CITY_COORDS
  for (const part of parts) {
    const key = part.toLowerCase();
    if (CITY_COORDS[key]) return CITY_COORDS[key];
  }
  for (const part of parts) {
    const pLow = part.toLowerCase();
    for (const [key, coords] of Object.entries(CITY_COORDS)) {
      if (pLow.includes(key) || key.includes(pLow)) return coords;
    }
  }

  return [19.076, 72.8777];
}

function buildSmoothFallbackRoute(start, end, steps = 40) {
  const points = [];
  const midLat = (start[0] + end[0]) / 2 + 0.18;
  const midLng = (start[1] + end[1]) / 2 - 0.12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const lat = inv * inv * start[0] + 2 * inv * t * midLat + t * t * end[0];
    const lng = inv * inv * start[1] + 2 * inv * t * midLng + t * t * end[1];
    points.push([lat, lng]);
  }
  return points;
}

export async function fetchHighwayRoute(originName, destName) {
  const [start, end] = await Promise.all([geocodeCity(originName), geocodeCity(destName)]);

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson`;
    const resp = await fetch(url);
    const data = await resp.json();
    const route = data?.routes?.[0];
    if (route?.geometry?.coordinates?.length > 1) {
      const points = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      return {
        start,
        end,
        points,
        distanceKm: Math.round((route.distance || 0) / 1000),
        durationMin: Math.round((route.duration || 0) / 60),
        source: 'osrm',
      };
    }
  } catch {
    // fallback below
  }

  return {
    start,
    end,
    points: buildSmoothFallbackRoute(start, end),
    distanceKm: null,
    durationMin: null,
    source: 'fallback',
  };
}
