import React from 'react';
import { Palette } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeSwitcher({ compact = false }) {
  const { theme, setTheme, themes } = useTheme();

  return (
    <div
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-sm"
      title="Switch color theme"
    >
      {!compact && <Palette className="w-3.5 h-3.5 text-slate-400 mr-0.5 hidden sm:block" />}
      {themes.map((t) => {
        const active = theme === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => setTheme(t.id)}
            aria-label={`Switch to ${t.label} theme`}
            title={`${t.label} theme`}
            className={`w-5 h-5 rounded-full transition-all duration-300 ${
              active
                ? 'scale-110 ring-2 ring-offset-2 ring-slate-800 shadow-md'
                : 'opacity-70 hover:opacity-100 hover:scale-110'
            }`}
            style={{ background: t.dot }}
          />
        );
      })}
    </div>
  );
}
