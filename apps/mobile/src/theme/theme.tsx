import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, useColorScheme, type ColorSchemeName } from 'react-native';
import type { ThemeProvider as UiThemeProviderType, themes as uiThemesType } from '@trainerpro/ui';
import type { StatusBar as ExpoStatusBarType } from 'expo-status-bar';
import { useClientPreferencesStore } from '../store/client-preferences.store';
import { DARK, isThemeMode, LIGHT, type MobileTheme, type ResolvedTheme, type ThemeMode } from './light';

export { DARK, isThemeMode, LIGHT, type MobileTheme, type ResolvedTheme, type ThemeMode };

export type MobileThemeContextValue = {
  isDark: boolean;
  mode: ThemeMode;
  resolved: ResolvedTheme;
  theme: MobileTheme;
};

type UiThemeModule = {
  ThemeProvider: typeof UiThemeProviderType;
  themes: typeof uiThemesType;
};

type StatusBarModule = {
  StatusBar: typeof ExpoStatusBarType;
};

type MediaQueryLike = {
  matches: boolean;
  addEventListener?: (type: 'change', listener: (event: { matches: boolean }) => void) => void;
  removeEventListener?: (type: 'change', listener: (event: { matches: boolean }) => void) => void;
  addListener?: (listener: (event: { matches: boolean }) => void) => void;
  removeListener?: (listener: (event: { matches: boolean }) => void) => void;
};

const DEFAULT_CONTEXT: MobileThemeContextValue = {
  isDark: false,
  mode: 'light',
  resolved: 'light',
  theme: LIGHT,
};

const MobileThemeContext = createContext<MobileThemeContextValue>(DEFAULT_CONTEXT);
const styleCache = new WeakMap<MobileTheme, WeakMap<object, unknown>>();

const readNativeColorScheme: () => ColorSchemeName = typeof useColorScheme === 'function' ? useColorScheme : () => null;

export function resolveThemeMode(mode: ThemeMode, systemScheme: ColorSchemeName): ResolvedTheme {
  if (mode === 'dark') return 'dark';
  if (mode === 'light') return 'light';
  return systemScheme === 'dark' ? 'dark' : 'light';
}

function getWebDarkMediaQuery(): MediaQueryLike | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null;
  }
  return window.matchMedia('(prefers-color-scheme: dark)') as MediaQueryLike;
}

function readWebColorScheme(): ResolvedTheme | null {
  const media = getWebDarkMediaQuery();
  if (!media) return null;
  return media.matches ? 'dark' : 'light';
}

function useSystemColorScheme(): ColorSchemeName {
  const nativeScheme = readNativeColorScheme();
  const [webScheme, setWebScheme] = useState<ResolvedTheme | null>(() => readWebColorScheme());

  useEffect(() => {
    const media = getWebDarkMediaQuery();
    if (!media) return undefined;
    const update = (event?: { matches: boolean }) => {
      const dark = typeof event?.matches === 'boolean' ? event.matches : media.matches;
      setWebScheme(dark ? 'dark' : 'light');
    };
    update();
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', update);
      return () => media.removeEventListener?.('change', update);
    }
    if (typeof media.addListener === 'function') {
      media.addListener(update);
      return () => media.removeListener?.(update);
    }
    return undefined;
  }, []);

  return Platform.OS === 'web' ? (webScheme ?? nativeScheme) : nativeScheme;
}

function loadUiThemeModule(): UiThemeModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy load keeps Node Jest suites isolated
    return require('@trainerpro/ui') as UiThemeModule;
  } catch {
    return null;
  }
}

function loadStatusBarModule(): StatusBarModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy load avoids Node CJS failure on TS main
    return require('expo-status-bar') as StatusBarModule;
  } catch {
    return null;
  }
}

export function applyWebTheme(resolved: ResolvedTheme, theme: MobileTheme, uiColors?: Record<string, string>): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const root = document.documentElement;
  if (uiColors) {
    for (const [key, color] of Object.entries(uiColors)) {
      root.style.setProperty(`--tp-${key}`, color);
    }
  }
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  if (document.body) {
    document.body.style.backgroundColor = theme.bgSoft;
  }
}

export function MobileThemeProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const mode = useClientPreferencesStore((state) => state.themeMode);
  const systemScheme = useSystemColorScheme();
  const resolved = resolveThemeMode(mode, systemScheme);
  const isDark = resolved === 'dark';
  const theme = isDark ? DARK : LIGHT;
  const uiModule = loadUiThemeModule();
  const statusBarModule = loadStatusBarModule();

  useEffect(() => {
    const uiColors = uiModule?.themes?.[resolved]?.colors;
    applyWebTheme(resolved, theme, uiColors);
  }, [resolved, theme, uiModule]);

  const value = useMemo<MobileThemeContextValue>(() => ({ isDark, mode, resolved, theme }), [isDark, mode, resolved, theme]);

  const ExpoStatusBar = statusBarModule?.StatusBar;
  const UiThemeProvider = uiModule?.ThemeProvider;
  const statusBarStyle = isDark ? 'light' : 'dark';
  const content = (
    <>
      {ExpoStatusBar ? <ExpoStatusBar style={statusBarStyle} /> : null}
      {children}
    </>
  );

  return (
    <MobileThemeContext.Provider value={value}>
      {UiThemeProvider ? <UiThemeProvider name={resolved}>{content}</UiThemeProvider> : content}
    </MobileThemeContext.Provider>
  );
}

export function useMobileTheme(): MobileThemeContextValue {
  return useContext(MobileThemeContext);
}

export function useThemedStyles<T extends StyleSheet.NamedStyles<T>>(factory: (theme: MobileTheme) => T): T {
  const { theme } = useMobileTheme();
  return useMemo(() => {
    let themeCache = styleCache.get(theme);
    if (!themeCache) {
      themeCache = new WeakMap<object, unknown>();
      styleCache.set(theme, themeCache);
    }
    const cached = themeCache.get(factory);
    if (cached) return cached as T;
    const created = StyleSheet.create(factory(theme));
    themeCache.set(factory, created);
    return created;
  }, [factory, theme]);
}
