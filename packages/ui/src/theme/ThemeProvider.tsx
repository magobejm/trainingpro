import React, { createContext, useContext, useMemo } from 'react';
import { Platform } from 'react-native';
import {
  brandAccents,
  colors,
  lightTheme,
  themes,
  type BrandAccent,
  type ColorPalette,
  type Theme,
  type ThemeName,
} from './tokens';

const ThemeContext = createContext<Theme>(lightTheme);

type Props = {
  children: React.ReactNode;
  name?: ThemeName;
  accent?: BrandAccent | null;
};

export function ThemeProvider({ children, name = 'light', accent }: Props): React.JSX.Element {
  const theme = useMemo(() => {
    const base = themes[name] ?? lightTheme;
    return accent ? { ...base, colors: { ...base.colors, ...brandAccents[accent][base.name] } } : base;
  }, [name, accent]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/** Devuelve el tema activo; sin ThemeProvider usa el tema claro. */
export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/** On web retains CSS variables (`--tp-*`); on native resolves active ThemeProvider colors. */
export function useThemeColors(): ColorPalette {
  const theme = useTheme();
  return Platform.OS === 'web' ? colors : theme.colors;
}
