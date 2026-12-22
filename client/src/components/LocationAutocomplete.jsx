import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Loader2 } from 'lucide-react';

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

    const isPincode = /^\d{6}$/.test(q);
    setActiveIdx(-1);

    if (q.length < 2) {
      setItems([]);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setLoading(true);
      try {
        if (isPincode) {
          const [postResp, nomResp] = await Promise.allSettled([
            fetch(`https://api.postalpincode.in/pincode/${q}`, { signal: ctrl.signal }),
            fetch(
              `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=in&limit=4&postalcode=${encodeURIComponent(q)}`,
              { signal: ctrl.signal }
            ),
          ]);

          const merged = [];
          if (postResp.status === 'fulfilled') {
            const postJson = await postResp.value.json();
            const offices = postJson?.[0]?.PostOffice;
            if (Array.isArray(offices)) {
              for (const po of offices) {
                const name = String(po.Name || '').trim();
                const block = String(po.Block || '').trim();
                const district = String(po.District || '').trim();
                const state = String(po.State || '').trim();
                const labelParts = [name];
                if (block && block !== 'NA' && block.toLowerCase() !== name.toLowerCase()) labelParts.push(block);
                if (district && district.toLowerCase() !== name.toLowerCase() && district.toLowerCase() !== block.toLowerCase()) {
                  labelParts.push(district);
                }
                if (state) labelParts.push(state);
                const label = `${labelParts.join(', ')} - ${q}`;
                const region = [block !== 'NA' ? block : '', district, state, `PIN ${q}`]
                  .filter(Boolean)
                  .join(', ');
                if (!merged.some((m) => m.label.toLowerCase() === label.toLowerCase())) {
                  merged.push({ label, short: name, region, coords: null });
                }
              }
            }
          }

          if (nomResp.status === 'fulfilled') {
            const nomData = await nomResp.value.json();
            if (Array.isArray(nomData)) {
              for (const r of nomData.map(formatNominatimItem)) {
                if (!merged.some((m) => m.short.toLowerCase() === r.short.toLowerCase())) {
                  merged.push(r);
                }
              }
            }
          }

          setItems(merged.slice(0, 12));
        } else {
          const searchParams = `format=json&addressdetails=1&countrycodes=in&limit=8&q=${encodeURIComponent(q)}`;
          const resp = await fetch(`https://nominatim.openstreetmap.org/search?${searchParams}`, {
            signal: ctrl.signal,
          });
          const data = await resp.json();
          if (Array.isArray(data)) {
            const merged = [];
            for (const r of data.map(formatNominatimItem)) {
              if (!merged.some((m) => m.label.toLowerCase() === r.label.toLowerCase())) {
                merged.push(r);
              }
            }
            setItems(merged.slice(0, 8));
          }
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
