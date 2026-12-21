import { bottomNavPaddingBottom, overlaySafeAreaPadding, resolveTopInset, shellSafeAreaPadding } from '../safe-area';

describe('bottomNavPaddingBottom', () => {
  it('keeps the current gap when the system bar inset is zero', () => {
    expect(bottomNavPaddingBottom(0)).toBe(16);
  });

  it('adds the system navigation inset under the bottom bar', () => {
    expect(bottomNavPaddingBottom(48)).toBe(64);
  });
});

describe('resolveTopInset', () => {
  it('falls back to StatusBar.currentHeight on Android when insets.top is zero', () => {
    expect(resolveTopInset(0, 'android', 42)).toBe(42);
  });

  it('uses the larger inset on Android punch-hole screens without double padding', () => {
    expect(resolveTopInset(54, 'android', 24)).toBe(54);
  });

  it('returns insets.top on Android when StatusBar.currentHeight is undefined', () => {
    expect(resolveTopInset(32, 'android', undefined)).toBe(32);
  });

  it('ignores StatusBar.currentHeight on iOS and returns 0 on web when inset is zero', () => {
    expect(resolveTopInset(47, 'ios', 20)).toBe(47);
    expect(resolveTopInset(0, 'web', 24)).toBe(0);
  });
});

describe('safe area padding helpers', () => {
  it('computes shell padding without bottom inset and clamps negatives to zero', () => {
    expect(shellSafeAreaPadding({ bottom: 24, left: -2, right: 8, top: 0 }, 'android', 40)).toEqual({
      paddingLeft: 0,
      paddingRight: 8,
      paddingTop: 40,
    });
  });

  it('includes clamped bottom inset for overlays and full-screen modals', () => {
    expect(overlaySafeAreaPadding({ bottom: 24, left: 0, right: 0, top: 52 }, 'android', 24)).toEqual({
      paddingBottom: 24,
      paddingLeft: 0,
      paddingRight: 0,
      paddingTop: 52,
    });
    expect(overlaySafeAreaPadding({ bottom: -4, left: 0, right: 0, top: 44 }, 'ios', null)).toEqual({
      paddingBottom: 0,
      paddingLeft: 0,
      paddingRight: 0,
      paddingTop: 44,
    });
  });
});
