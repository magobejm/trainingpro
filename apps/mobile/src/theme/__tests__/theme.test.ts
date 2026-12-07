import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DARK, LIGHT, type MobileTheme, type ThemeMode } from '../light';

let mockColorScheme: 'light' | 'dark' | null = 'light';
let mockThemeMode: ThemeMode = 'light';
let mockStatusBarStyle: string | null = null;
let mockUiThemeName: string | null = null;

jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
  StyleSheet: { create: (styles: unknown) => styles },
  useColorScheme: () => mockColorScheme,
}));

jest.mock('../../store/client-preferences.store', () => ({
  useClientPreferencesStore: <T>(selector: (state: { themeMode: ThemeMode }) => T): T =>
    selector({ themeMode: mockThemeMode }),
}));

jest.mock(
  '@trainerpro/ui',
  () => {
    const react = jest.requireActual<typeof import('react')>('react');
    return {
      ThemeProvider: ({ children, name }: { children: React.ReactNode; name: string }) => {
        mockUiThemeName = name;
        return react.createElement('div', { 'data-ui-theme': name }, children);
      },
      themes: {
        dark: {
          colors: { background: '#0f172a', primary: '#93c5fd', surface: '#182337', text: '#f1f5f9' },
          name: 'dark',
        },
        light: {
          colors: { background: '#f1f5f9', primary: '#2563eb', surface: '#ffffff', text: '#0f172a' },
          name: 'light',
        },
      },
    };
  },
  { virtual: true },
);

jest.mock(
  'expo-status-bar',
  () => ({
    StatusBar: ({ style }: { style: string }) => {
      mockStatusBarStyle = style;
      return null;
    },
  }),
  { virtual: true },
);

import { applyWebTheme, MobileThemeProvider, resolveThemeMode, useMobileTheme, useThemedStyles } from '../theme';

type ColorKey = {
  [K in keyof MobileTheme]: MobileTheme[K] extends string ? K : never;
}[keyof MobileTheme];

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)].sort((a, b) => b - a);
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
}

const CRITICAL_CONTRAST_PAIRS: ReadonlyArray<readonly [ColorKey, ColorKey]> = [
  ['text', 'bg'],
  ['text', 'bgSoft'],
  ['text', 'bgCard'],
  ['textStrong', 'bg'],
  ['textStrong', 'bgSoft'],
  ['textStrong', 'bgCard'],
  ['textMuted', 'bg'],
  ['textMuted', 'bgSoft'],
  ['textMuted', 'bgCard'],
  ['textOnNavy', 'bgNavy'],
  ['textOnNavy', 'bgNavySoft'],
  ['textOnNavy', 'accent'],
  ['textOnNavy', 'emeraldBg'],
  ['textOnNavy', 'redBg'],
  ['textOnNavyMuted', 'bgNavy'],
  ['textOnNavyMuted', 'bgNavySoft'],
  ['accentDark', 'bgCard'],
  ['accentDark', 'bgSoft'],
  ['accentDark', 'accentSoft'],
  ['accentText', 'bgCard'],
  ['accentText', 'bgSoft'],
  ['accentText', 'accentSoft'],
  ['success', 'emeraldSoft'],
  ['success', 'bgCard'],
  ['error', 'redSoft'],
  ['error', 'bgCard'],
  ['indigo', 'indigoSoft'],
  ['indigo', 'bgCard'],
];

beforeEach(() => {
  mockColorScheme = 'light';
  mockThemeMode = 'light';
  mockStatusBarStyle = null;
  mockUiThemeName = null;
});

describe('mobile theme WCAG AA contrast', () => {
  it.each([
    ['LIGHT', LIGHT],
    ['DARK', DARK],
  ] as const)('meets >= 4.5:1 WCAG AA contrast across every critical pair in %s', (_name, palette) => {
    for (const [fg, bg] of CRITICAL_CONTRAST_PAIRS) {
      const ratio = contrastRatio(palette[fg], palette[bg]);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps identical token keys and radii across LIGHT and DARK', () => {
    expect(Object.keys(DARK).sort()).toEqual(Object.keys(LIGHT).sort());
    expect(DARK.radiusSm).toBe(LIGHT.radiusSm);
    expect(DARK.radiusMd).toBe(LIGHT.radiusMd);
    expect(DARK.radiusLg).toBe(LIGHT.radiusLg);
    expect(DARK.radiusXl).toBe(LIGHT.radiusXl);
    expect(DARK.radius2xl).toBe(LIGHT.radius2xl);
    expect(DARK.radiusFull).toBe(LIGHT.radiusFull);
  });
});

describe('resolveThemeMode', () => {
  it('resolves explicit light, explicit dark, and system modes', () => {
    expect(resolveThemeMode('light', 'dark')).toBe('light');
    expect(resolveThemeMode('light', 'light')).toBe('light');
    expect(resolveThemeMode('dark', 'light')).toBe('dark');
    expect(resolveThemeMode('dark', null)).toBe('dark');
    expect(resolveThemeMode('system', 'dark')).toBe('dark');
    expect(resolveThemeMode('system', 'light')).toBe('light');
    expect(resolveThemeMode('system', null)).toBe('light');
    expect(resolveThemeMode('system', undefined)).toBe('light');
  });
});

describe('MobileThemeProvider, useMobileTheme and useThemedStyles', () => {
  const buildProbeStyles = jest.fn((t: MobileTheme) => ({
    box: { backgroundColor: t.bgCard, color: t.textStrong },
  }));

  function Probe(): React.JSX.Element {
    const ctx = useMobileTheme();
    const styles = useThemedStyles(buildProbeStyles);
    return React.createElement(
      'span',
      null,
      `${ctx.mode}|${ctx.resolved}|${String(ctx.isDark)}|${styles.box.backgroundColor}`,
    );
  }

  beforeEach(() => {
    buildProbeStyles.mockClear();
  });

  it('provides LIGHT theme by default and sets dark status bar', () => {
    const html = renderToStaticMarkup(React.createElement(MobileThemeProvider, null, React.createElement(Probe)));
    expect(html).toContain(`light|light|false|${LIGHT.bgCard}`);
    expect(mockUiThemeName).toBe('light');
    expect(mockStatusBarStyle).toBe('dark');
  });

  it('provides DARK theme when preference is dark and sets light status bar', () => {
    mockThemeMode = 'dark';
    const html = renderToStaticMarkup(React.createElement(MobileThemeProvider, null, React.createElement(Probe)));
    expect(html).toContain(`dark|dark|true|${DARK.bgCard}`);
    expect(mockUiThemeName).toBe('dark');
    expect(mockStatusBarStyle).toBe('light');
  });

  it('follows system color scheme when preference is system', () => {
    mockColorScheme = 'dark';
    mockThemeMode = 'system';
    const html = renderToStaticMarkup(React.createElement(MobileThemeProvider, null, React.createElement(Probe)));
    expect(html).toContain(`system|dark|true|${DARK.bgCard}`);
    expect(mockUiThemeName).toBe('dark');
    expect(mockStatusBarStyle).toBe('light');
  });

  it('caches themed styles per theme and factory reference', () => {
    const factory = jest.fn((t: MobileTheme) => ({ box: { backgroundColor: t.bgSoft } }));
    function CachedProbe(): React.JSX.Element {
      const s = useThemedStyles(factory);
      return React.createElement('span', null, s.box.backgroundColor);
    }
    renderToStaticMarkup(React.createElement(MobileThemeProvider, null, React.createElement(CachedProbe)));
    renderToStaticMarkup(React.createElement(MobileThemeProvider, null, React.createElement(CachedProbe)));
    expect(factory).toHaveBeenCalledTimes(1);

    mockThemeMode = 'dark';
    renderToStaticMarkup(React.createElement(MobileThemeProvider, null, React.createElement(CachedProbe)));
    expect(factory).toHaveBeenCalledTimes(2);
  });

  it('applies --tp-* CSS variables, colorScheme, and body background on web', () => {
    const cssProps = new Map<string, string>();
    const fakeDocument = {
      body: { style: { backgroundColor: '' } },
      documentElement: {
        dataset: {} as Record<string, string>,
        style: {
          colorScheme: '',
          setProperty: (k: string, v: string) => cssProps.set(k, v),
        },
      },
    };
    const prevDoc = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = fakeDocument;
    try {
      applyWebTheme('dark', DARK, { background: '#0f172a', primary: '#93c5fd' });
      expect(cssProps.get('--tp-background')).toBe('#0f172a');
      expect(cssProps.get('--tp-primary')).toBe('#93c5fd');
      expect(fakeDocument.documentElement.dataset.theme).toBe('dark');
      expect(fakeDocument.documentElement.style.colorScheme).toBe('dark');
      expect(fakeDocument.body.style.backgroundColor).toBe(DARK.bgSoft);
    } finally {
      (globalThis as { document?: unknown }).document = prevDoc;
    }
  });
});
