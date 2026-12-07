import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { clientPlanColors, clientPlanDarkColors, clientPlanDarkDecorations, clientPlanDecorations } from '../theme/tokens';

export { clientPlanColors as LIGHT } from '../theme/tokens';
export type LightTheme = typeof clientPlanColors;

export type ClientPlanPalette = {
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

export type ClientPlanDecorations = {
  isometricBackground: string;
  plioBackground: string;
  plioText: string;
  sportBackground: string;
  imageOverlay: string;
  imageLabel: string;
  groupBackground: string;
  groupBorder: string;
};

export type ClientPlanTheme = {
  colors: ClientPlanPalette;
  decorations: ClientPlanDecorations;
  isDark: boolean;
};

const LIGHT_CLIENT_PLAN: ClientPlanTheme = {
  colors: {
    ...clientPlanColors,
    accentText: clientPlanColors.accent,
  },
  decorations: { ...clientPlanDecorations },
  isDark: false,
};

const DARK_CLIENT_PLAN: ClientPlanTheme = {
  colors: {
    ...clientPlanDarkColors,
    accentText: clientPlanDarkColors.accentDark,
  },
  decorations: { ...clientPlanDarkDecorations },
  isDark: true,
};

export function useClientPlanTheme(): ClientPlanTheme {
  const theme = useTheme();
  return theme.name === 'dark' ? DARK_CLIENT_PLAN : LIGHT_CLIENT_PLAN;
}

export function useClientPlanStyles<T extends StyleSheet.NamedStyles<T>>(factory: (planTheme: ClientPlanTheme) => T): T {
  const planTheme = useClientPlanTheme();
  return useMemo(() => StyleSheet.create(factory(planTheme)), [factory, planTheme]);
}
