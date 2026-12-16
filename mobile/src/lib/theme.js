// ── Colour themes ─────────────────────────────────────────────────────────
// Switch the whole app's look by changing THEME (then restart with `npx expo start --clear`).
//   sunset – violet → pink → orange (default)
//   ocean  – blue → cyan → emerald (matches the website)
//   forest – emerald → teal → lime
//   royal  – indigo → purple → gold
export const THEME = 'sunset';

const THEMES = {
  sunset: {
    primary: '#7c3aed', blue: '#7c3aed', cyan: '#ec4899', soft: '#f5f3ff', onBrand: '#fce7f3', highlight: '#fde68a',
    bg: '#f7f5fc', border: '#e7e3f3', dark: '#1a1033',
    brand: ['#6d28d9', '#db2777', '#f97316'],
    hero: ['#1a1033', '#4c1d95', '#be185d'],
    shift: [['#6d28d9', '#db2777', '#f97316'], ['#db2777', '#f97316', '#eab308'], ['#4f46e5', '#7c3aed', '#db2777']],
  },
  ocean: {
    primary: '#0891b2', blue: '#2563eb', cyan: '#06b6d4', soft: '#ecfeff', onBrand: '#cffafe', highlight: '#67e8f9',
    bg: '#f4f7fb', border: '#e2e8f0', dark: '#0b1220',
    brand: ['#1d4ed8', '#0891b2', '#059669'],
    hero: ['#0b1220', '#1e3a8a', '#0e7490'],
    shift: [['#1d4ed8', '#0891b2', '#059669'], ['#0891b2', '#059669', '#65a30d'], ['#4f46e5', '#2563eb', '#0891b2']],
  },
  forest: {
    primary: '#059669', blue: '#059669', cyan: '#14b8a6', soft: '#ecfdf5', onBrand: '#d1fae5', highlight: '#bef264',
    bg: '#f3f8f5', border: '#dfeae4', dark: '#052e1f',
    brand: ['#047857', '#0d9488', '#65a30d'],
    hero: ['#052e1f', '#065f46', '#0f766e'],
    shift: [['#047857', '#0d9488', '#65a30d'], ['#0d9488', '#65a30d', '#ca8a04'], ['#0f766e', '#047857', '#0d9488']],
  },
  royal: {
    primary: '#4f46e5', blue: '#4338ca', cyan: '#9333ea', soft: '#eef2ff', onBrand: '#e0e7ff', highlight: '#fcd34d',
    bg: '#f5f6fc', border: '#e2e4f3', dark: '#111133',
    brand: ['#312e81', '#6d28d9', '#c026d3'],
    hero: ['#111133', '#312e81', '#6d28d9'],
    shift: [['#312e81', '#6d28d9', '#c026d3'], ['#6d28d9', '#c026d3', '#f59e0b'], ['#1e3a8a', '#4338ca', '#6d28d9']],
  },
};
const T = THEMES[THEME] || THEMES.sunset;

export const C = {
  bg: T.bg,
  card: '#ffffff',
  border: T.border,
  text: '#0f172a',
  sub: '#64748b',
  faint: '#94a3b8',
  primary: T.primary,   // links, icons, active tint
  blue: T.blue,         // primary button gradient start
  cyan: T.cyan,         // primary button gradient end, selected borders, glows
  soft: T.soft,         // selected tile background
  onBrand: T.onBrand,   // small text on brand gradients
  highlight: T.highlight, // highlighted words on dark heroes
  emerald: '#10b981',
  amber: '#f59e0b',
  rose: '#e11d48',
  violet: '#7c3aed',
  dark: T.dark,
};

export const BRAND = T.brand;          // main brand gradient
export const HERO = T.hero;            // dark hero backdrops
export const SHIFT = T.shift;          // palettes an animated gradient drifts through

export const TONES = {
  blue: ['#3b82f6', '#1d4ed8'],
  emerald: ['#10b981', '#047857'],
  violet: ['#8b5cf6', '#6d28d9'],
  rose: ['#fb7185', '#dc2626'],
  amber: ['#fbbf24', '#b45309'],
  cyan: ['#22d3ee', '#0d9488'],
  fuchsia: ['#d946ef', '#db2777'],
  orange: ['#fb923c', '#b45309'],
  sky: ['#38bdf8', '#2563eb'],
};

// Status badge colours: [background, text]
export const BADGE = {
  success: ['#d1fae5', '#047857'],
  warn: ['#fef3c7', '#b45309'],
  danger: ['#ffe4e6', '#be123c'],
  info: ['#e0f2fe', '#0369a1'],
  neutral: ['#f1f5f9', '#475569'],
  violet: ['#ede9fe', '#6d28d9'],
};

export const STATUS_TONE = {
  active: 'success', paid: 'success', delivered: 'success', replied: 'success', converted: 'success', live: 'success',
  pending: 'warn', new: 'warn', unread: 'warn', processing: 'info', read: 'info', contacted: 'info',
  inactive: 'neutral', cancelled: 'neutral', closed: 'neutral', hidden: 'danger',
  expired: 'danger', failed: 'danger', overdue: 'danger',
  refunded: 'violet',
};

export const LEVEL_TONE = { Beginner: 'success', Intermediate: 'info', Advanced: 'danger', 'All Levels': 'violet' };

// Shared stack header look
export const HEADER = {
  headerStyle: { backgroundColor: '#fff' },
  headerTitleStyle: { fontWeight: '800', color: C.text },
  headerTintColor: C.primary,
  headerShadowVisible: false,
  contentStyle: { backgroundColor: C.bg },
  headerBackButtonDisplayMode: 'minimal',
  animation: 'slide_from_right',     // native push transition on every stack screen
  gestureEnabled: true,
};
