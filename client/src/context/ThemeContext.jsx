import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);
const STORAGE_KEY = 'k3_rides_color_theme';

export const THEMES = [
  { id: 'violet', label: 'Violet', dot: 'linear-gradient(135deg,#5b4bff,#ec4899)' },
  { id: 'ocean', label: 'Ocean', dot: 'linear-gradient(135deg,#0284c7,#10b981)' },
  { id: 'sunset', label: 'Sunset', dot: 'linear-gradient(135deg,#f97316,#db2777)' },
];

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem(STORAGE_KEY) || 'violet');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, setTheme, themes: THEMES }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
