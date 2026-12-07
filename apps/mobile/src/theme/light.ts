export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

export type MobileTheme = {
  bg: string;
  bgSoft: string;
  bgCard: string;
  bgNavy: string;
  bgNavySoft: string;
  text: string;
  textStrong: string;
  textMuted: string;
  textOnNavy: string;
  textOnNavyMuted: string;
  accent: string;
  accentDark: string;
  accentText: string;
  accentSoft: string;
  accentMuted: string;
  border: string;
  borderStrong: string;
  emerald: string;
  emeraldSoft: string;
  emeraldBg: string;
  red: string;
  redSoft: string;
  redBg: string;
  purple: string;
  indigo: string;
  indigoSoft: string;
  orange: string;
  amber: string;
  shadow: string;
  overlay: string;
  error: string;
  success: string;
  radiusSm: number;
  radiusMd: number;
  radiusLg: number;
  radiusXl: number;
  radius2xl: number;
  radiusFull: number;
};

/** Light blue theme tokens (WCAG AA contrast verified) */
export const LIGHT: MobileTheme = {
  bg: '#dbeafe',
  bgSoft: '#eff6ff',
  bgCard: '#ffffff',
  bgNavy: '#1e3a8a',
  bgNavySoft: '#1e40af',
  text: '#172554',
  textStrong: '#0f172a',
  textMuted: '#475569',
  textOnNavy: '#ffffff',
  textOnNavyMuted: '#bfdbfe',
  accent: '#2563eb',
  accentDark: '#1d4ed8',
  accentText: '#1d4ed8',
  accentSoft: '#dbeafe',
  accentMuted: '#93c5fd',
  border: '#dbeafe',
  borderStrong: '#bfdbfe',
  emerald: '#10b981',
  emeraldSoft: '#d1fae5',
  emeraldBg: '#047857',
  red: '#f87171',
  redSoft: '#fee2e2',
  redBg: '#dc2626',
  purple: '#a855f7',
  indigo: '#4f46e5',
  indigoSoft: '#e0e7ff',
  orange: '#fb923c',
  amber: '#fbbf24',
  shadow: 'rgba(30, 58, 138, 0.08)',
  overlay: 'rgba(23, 37, 84, 0.4)',
  error: '#b91c1c',
  success: '#047857',
  radiusSm: 12,
  radiusMd: 16,
  radiusLg: 20,
  radiusXl: 24,
  radius2xl: 28,
  radiusFull: 999,
};

/** Dark slate/navy theme tokens (WCAG AA contrast verified) */
export const DARK: MobileTheme = {
  bg: '#0b1220',
  bgSoft: '#0f172a',
  bgCard: '#182337',
  bgNavy: '#172554',
  bgNavySoft: '#1e3a8a',
  text: '#e2e8f0',
  textStrong: '#f8fafc',
  textMuted: '#a5b4c8',
  textOnNavy: '#f8fafc',
  textOnNavyMuted: '#cbd5e1',
  accent: '#2563eb',
  accentDark: '#93c5fd',
  accentText: '#93c5fd',
  accentSoft: '#172f50',
  accentMuted: '#93c5fd',
  border: '#2a3a54',
  borderStrong: '#475569',
  emerald: '#34d399',
  emeraldSoft: '#11372a',
  emeraldBg: '#047857',
  red: '#f87171',
  redSoft: '#451a22',
  redBg: '#dc2626',
  purple: '#c084fc',
  indigo: '#a5b4fc',
  indigoSoft: '#242752',
  orange: '#fb923c',
  amber: '#fbbf24',
  shadow: 'rgba(2, 6, 23, 0.45)',
  overlay: 'rgba(2, 6, 23, 0.72)',
  error: '#fca5a5',
  success: '#4ade80',
  radiusSm: 12,
  radiusMd: 16,
  radiusLg: 20,
  radiusXl: 24,
  radius2xl: 28,
  radiusFull: 999,
};

export type LightTheme = MobileTheme;
