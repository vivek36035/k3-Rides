import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Loader2 } from 'lucide-react';

const POPULAR_INDIAN_PLACES = [
  { label: 'Mumbai, Maharashtra', short: 'Mumbai', region: 'Maharashtra', coords: [19.076, 72.8777] },
  { label: 'Pune, Maharashtra', short: 'Pune', region: 'Maharashtra', coords: [18.5204, 73.8567] },
  { label: 'Delhi, Delhi', short: 'Delhi', region: 'Delhi NCR', coords: [28.6139, 77.209] },
  { label: 'Bengaluru, Karnataka', short: 'Bengaluru', region: 'Karnataka', coords: [12.9716, 77.5946] },
  { label: 'Hyderabad, Telangana', short: 'Hyderabad', region: 'Telangana', coords: [17.385, 78.4867] },
  { label: 'Chennai, Tamil Nadu', short: 'Chennai', region: 'Tamil Nadu', coords: [13.0827, 80.2707] },
  { label: 'Ahmedabad, Gujarat', short: 'Ahmedabad', region: 'Gujarat', coords: [23.0225, 72.5714] },
  { label: 'Surat, Gujarat', short: 'Surat', region: 'Gujarat', coords: [21.1702, 72.8311] },
  { label: 'Jaipur, Rajasthan', short: 'Jaipur', region: 'Rajasthan', coords: [26.9124, 75.7873] },
  { label: 'Kolkata, West Bengal', short: 'Kolkata', region: 'West Bengal', coords: [22.5726, 88.3639] },
  { label: 'Nashik, Maharashtra', short: 'Nashik', region: 'Maharashtra', coords: [19.9975, 73.7898] },
  { label: 'Nagpur, Maharashtra', short: 'Nagpur', region: 'Maharashtra', coords: [21.1458, 79.0882] },
  { label: 'Kolhapur, Maharashtra', short: 'Kolhapur', region: 'Maharashtra', coords: [16.705, 74.2433] },
  { label: 'Sangli, Maharashtra', short: 'Sangli', region: 'Maharashtra', coords: [16.8524, 74.5815] },
  { label: 'Tasgaon, Sangli, Maharashtra', short: 'Tasgaon', region: 'Sangli, Maharashtra', coords: [17.0333, 74.6] },
  { label: 'Satara, Maharashtra', short: 'Satara', region: 'Maharashtra', coords: [17.6805, 74.0183] },
  { label: 'Solapur, Maharashtra', short: 'Solapur', region: 'Maharashtra', coords: [17.6599, 75.9064] },
  { label: 'Aurangabad, Maharashtra', short: 'Aurangabad', region: 'Maharashtra', coords: [19.8762, 75.3433] },
  { label: 'Aurangabad, Bihar', short: 'Aurangabad', region: 'Bihar', coords: [24.752, 84.3742] },
  { label: 'Indore, Madhya Pradesh', short: 'Indore', region: 'Madhya Pradesh', coords: [22.7196, 75.8577] },
  { label: 'Bhopal, Madhya Pradesh', short: 'Bhopal', region: 'Madhya Pradesh', coords: [23.2599, 77.4126] },
  { label: 'Vadodara, Gujarat', short: 'Vadodara', region: 'Gujarat', coords: [22.3072, 73.1812] },
  { label: 'Rajkot, Gujarat', short: 'Rajkot', region: 'Gujarat', coords: [22.3039, 70.8022] },
  { label: 'Chandigarh, Chandigarh', short: 'Chandigarh', region: 'Chandigarh', coords: [30.7333, 76.7794] },
  { label: 'Ludhiana, Punjab', short: 'Ludhiana', region: 'Punjab', coords: [30.901, 75.8573] },
  { label: 'Lucknow, Uttar Pradesh', short: 'Lucknow', region: 'Uttar Pradesh', coords: [26.8467, 80.9462] },
  { label: 'Kanpur, Uttar Pradesh', short: 'Kanpur', region: 'Uttar Pradesh', coords: [26.4499, 80.3319] },
  { label: 'Patna, Bihar', short: 'Patna', region: 'Bihar', coords: [25.5941, 85.1376] },
  { label: 'Kochi, Kerala', short: 'Kochi', region: 'Kerala', coords: [9.9312, 76.2673] },
];

function formatNominatimItem(item) {
  const addr = item.address || {};
  const specific =
    item.name ||
    addr.industrial ||
    addr.commercial ||
    addr.road ||
    addr.neighbourhood ||
    addr.suburb ||
    addr.quarter ||
    addr.village ||
    addr.hamlet ||
    addr.town ||
    addr.city ||
    addr.county ||
    addr.state_district ||
    String(item.display_name || '').split(',')[0].trim();

  const cityOrTown = addr.city || addr.town || addr.county || '';
  const district = addr.state_district || '';
  const state = addr.state || '';
  const postcode = addr.postcode || '';

  const regionParts = [];
  if (cityOrTown && cityOrTown.toLowerCase() !== specific.toLowerCase()) regionParts.push(cityOrTown);
  if (district && district.toLowerCase() !== specific.toLowerCase() && district.toLowerCase() !== cityOrTown.toLowerCase()) {
    regionParts.push(district);
  }
  if (state && state.toLowerCase() !== specific.toLowerCase()) regionParts.push(state);
  if (postcode) regionParts.push(`PIN ${postcode}`);

  const labelParts = [specific];
  if (cityOrTown && cityOrTown.toLowerCase() !== specific.toLowerCase()) labelParts.push(cityOrTown);
  if (state && state.toLowerCase() !== specific.toLowerCase()) labelParts.push(state);

  const labelBase = labelParts.join(', ');
  const label = postcode && !labelBase.includes(postcode) ? `${labelBase} - ${postcode}` : labelBase;

  const lat = Number(item.lat);
  const lon = Number(item.lon);

  return {
    label,
    short: specific,
    region: regionParts.join(', ') || 'India',
    coords: Number.isFinite(lat) && Number.isFinite(lon) ? [lat, lon] : null,
  };
}

export default function LocationAutocomplete({
  value,
  onChange,
  onSelectLocation,
  placeholder = 'City, village, or 6-digit PIN code',
  required = false,
  inputClassName = 'h-11',
  showIcon = true,
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const boxRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const q = String(value || '').trim();
    if (!open) return;

    const ql = q.toLowerCase();
    const isPincode = /^\d{6}$/.test(q);
    const localMatches = q && !isPincode
      ? POPULAR_INDIAN_PLACES.filter((p) => p.label.toLowerCase().includes(ql)).slice(0, 5)
      : q
      ? []
      : POPULAR_INDIAN_PLACES.slice(0, 6);

    setItems(localMatches);
    setActiveIdx(-1);

    if (q.length < 2) {
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setLoading(true);
      try {
        const searchParams = isPincode
          ? `format=json&addressdetails=1&countrycodes=in&limit=8&postalcode=${encodeURIComponent(q)}`
          : `format=json&addressdetails=1&countrycodes=in&limit=8&q=${encodeURIComponent(q)}`;
        const resp = await fetch(`https://nominatim.openstreetmap.org/search?${searchParams}`, {
          signal: ctrl.signal,
        });
        const data = await resp.json();
        if (Array.isArray(data)) {
          const remote = data.map(formatNominatimItem);
          const merged = [...localMatches];
          for (const r of remote) {
            if (!merged.some((m) => m.label.toLowerCase() === r.label.toLowerCase())) {
              merged.push(r);
            }
          }
          setItems(merged.slice(0, 8));
        }
      } catch {
        // keep localMatches if offline or aborted
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [value, open]);

  function selectPlace(place) {
    onChange(place.label);
    onSelectLocation?.({ label: place.label, coords: place.coords || null });
    setOpen(false);
    setActiveIdx(-1);
  }

  function handleKeyDown(e) {
    if (!open || items.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (prev <= 0 ? items.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIdx >= 0 && items[activeIdx]) {
      e.preventDefault();
      selectPlace(items[activeIdx]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div ref={boxRef} className="relative">
      {showIcon && (
        <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
      )}
      <input
        required={required}
        value={value}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          onSelectLocation?.({ label: e.target.value, coords: null });
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        className={`w-full ${showIcon ? 'pl-9 pr-8' : 'px-3 pr-8'} input-friendly ${inputClassName}`}
      />
      {loading && (
        <Loader2 className="w-3.5 h-3.5 text-brand animate-spin absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      )}

      {open && items.length > 0 && (
        <ul className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white rounded-xl border border-slate-200 shadow-xl max-h-60 overflow-y-auto py-1">
          {items.map((item, idx) => (
            <li key={`${item.label}-${idx}`}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectPlace(item);
                }}
                className={`w-full px-3 py-2 text-left flex items-center gap-2.5 transition ${
                  idx === activeIdx ? 'bg-brand-soft/70 text-brand' : 'hover:bg-slate-50 text-slate-800'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-brand shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold truncate">{item.short}</p>
                  <p className="text-[11px] text-slate-500 truncate">{item.region}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
