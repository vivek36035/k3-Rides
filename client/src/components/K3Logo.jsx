import React from 'react';

export default function K3Logo({ size = 'md', showWordmark = false }) {
  const dims = size === 'sm' ? 'w-10 h-8' : size === 'lg' ? 'w-14 h-11' : 'w-11 h-9';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${dims} relative rounded-lg border border-slate-200 bg-white shadow-sm flex flex-col items-center justify-center overflow-hidden`}
      >
        <svg viewBox="0 0 80 56" className="w-full h-full" aria-label="K3 Rides Logo">
          <rect x="0" y="0" width="80" height="56" rx="8" fill="#ffffff" />
          <path d="M4 12 L22 4 L76 4 L70 11 L20 11 Z" fill="#dc2626" opacity="0.92" />
          <path d="M6 18 L24 12 L74 12 L68 17 L22 17 Z" fill="#1e3a8a" />
          <text
            x="40"
            y="38"
            textAnchor="middle"
            fill="#1e3a8a"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="900"
            fontStyle="italic"
            fontSize="26"
            letterSpacing="-1.5"
          >
            K3
          </text>
          <rect x="10" y="42" width="60" height="10" rx="2" fill="#dc2626" />
          <text
            x="40"
            y="50"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="8.5"
            letterSpacing="2.4"
          >
            RIDES
          </text>
        </svg>
      </div>
      {showWordmark && (
        <div className="leading-tight">
          <div className="text-sm font-extrabold tracking-tight text-slate-900">K3 Transport Co.</div>
          <div className="text-[11px] font-medium text-slate-500">We Drive Your Business</div>
        </div>
      )}
    </div>
  );
}
