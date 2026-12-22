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

function haversineKm([lat1, lon1], [lat2, lon2]) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function geocodeCity(rawName) {
  const full = String(rawName || '')
    .replace(/\s*-\s*\d{6}$/, '')
    .trim();
  if (!full) return null;

  const hasQualifier = full.includes(',');
  const clean = full.split(',')[0].trim().toLowerCase();

  if (!hasQualifier && CITY_COORDS[clean]) return CITY_COORDS[clean];

  try {
    const q = encodeURIComponent(`${full}, India`);
    const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${q}`, {
      headers: { 'User-Agent': 'K3-Rides-Server/1.0' },
      signal: AbortSignal.timeout(4000),
    });
    const data = await resp.json();
    if (Array.isArray(data) && data[0]) {
      return [Number(data[0].lat), Number(data[0].lon)];
    }
  } catch {
    // fallback below
  }

  if (CITY_COORDS[clean]) return CITY_COORDS[clean];
  for (const [key, coords] of Object.entries(CITY_COORDS)) {
    if (clean.includes(key) || key.includes(clean)) return coords;
  }
  return null;
}

/**
 * Estimates real highway driving distance (in km) between two Indian cities/towns/villages
 * using exact coordinates (when provided) or geocoding + OSRM driving route,
 * falling back to Haversine * 1.25 road factor.
 */
function isValidCoords(c) {
  return Array.isArray(c) && c.length === 2 && Number.isFinite(Number(c[0])) && Number.isFinite(Number(c[1]));
}

async function estimateRouteDistanceKm(originName, destName, originCoords = null, destCoords = null) {
  const [start, end] = await Promise.all([
    isValidCoords(originCoords) ? [Number(originCoords[0]), Number(originCoords[1])] : geocodeCity(originName),
    isValidCoords(destCoords) ? [Number(destCoords[0]), Number(destCoords[1])] : geocodeCity(destName),
  ]);
  if (!start || !end) return 320;

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=false`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'K3-Rides-Server/1.0' },
      signal: AbortSignal.timeout(4000),
    });
    const data = await resp.json();
    const meters = data?.routes?.[0]?.distance;
    if (meters > 0) {
      return Math.max(10, Math.round(meters / 1000));
    }
  } catch {
    // fallback to Haversine road estimate
  }

  const straightKm = haversineKm(start, end);
  return Math.max(10, Math.round(straightKm * 1.25));
}

module.exports = { estimateRouteDistanceKm };
