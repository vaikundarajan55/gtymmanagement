// Admin sidebar colour themes, picked from the top bar's account menu (saved in this browser).
// glows: the three drifting colour lights behind the menu.
export const THEMES = {
  black: { label: 'Black', dark: true,  swatch: 'from-slate-700 to-zinc-900',    bg: 'from-slate-900 via-slate-800 to-zinc-900',     glows: ['#475569', '#334155', '#52525b'] },
  white: { label: 'White', dark: false, swatch: 'from-white to-slate-200',       bg: 'from-sky-50 via-indigo-50 to-emerald-50',      glows: ['#bae6fd', '#ddd6fe', '#a7f3d0'] },
  green: { label: 'Green', dark: true,  swatch: 'from-emerald-500 to-teal-700',  bg: 'from-emerald-800 via-teal-800 to-green-900',   glows: ['#34d399', '#2dd4bf', '#4ade80'] },
  blue:  { label: 'Blue',  dark: true,  swatch: 'from-sky-500 to-indigo-700',    bg: 'from-blue-800 via-indigo-800 to-sky-900',      glows: ['#60a5fa', '#818cf8', '#38bdf8'] },
  red:   { label: 'Red',   dark: true,  swatch: 'from-rose-500 to-red-700',      bg: 'from-rose-800 via-red-800 to-rose-900',        glows: ['#fb7185', '#f87171', '#fda4af'] },
};
// Accent colours the rest of the admin panel uses for each theme (buttons, table headers,
// card stripes, avatars, focus rings). Applied as CSS variables by AdminLayout.
export const ACCENTS = {
  black: { ac1: '#0f172a', ac2: '#475569', ac3: '#94a3b8', soft: '#e2e8f0', text: '#0f172a', rgb: '71 85 105' },
  white: { ac1: '#2563eb', ac2: '#06b6d4', ac3: '#10b981', soft: '#e0f2fe', text: '#0e7490', rgb: '6 182 212' },
  green: { ac1: '#047857', ac2: '#10b981', ac3: '#14b8a6', soft: '#d1fae5', text: '#047857', rgb: '16 185 129' },
  blue:  { ac1: '#1d4ed8', ac2: '#6366f1', ac3: '#0ea5e9', soft: '#e0e7ff', text: '#4338ca', rgb: '99 102 241' },
  red:   { ac1: '#be123c', ac2: '#ef4444', ac3: '#fb7185', soft: '#ffe4e6', text: '#be123c', rgb: '239 68 68' },
};

export const accentVars = (key) => {
  const a = ACCENTS[key] || ACCENTS.blue;
  return { '--ac1': a.ac1, '--ac2': a.ac2, '--ac3': a.ac3, '--ac-soft': a.soft, '--ac-text': a.text, '--ac-rgb': a.rgb };
};

export const THEME_KEY = 'gym_sidebar_theme';
export const DEFAULT_THEME = 'blue';

export const loadTheme = () => {
  try { const t = localStorage.getItem(THEME_KEY); return THEMES[t] ? t : DEFAULT_THEME; } catch { return DEFAULT_THEME; }
};

export const saveTheme = (key) => {
  try { localStorage.setItem(THEME_KEY, key); } catch { /* storage unavailable */ }
};
