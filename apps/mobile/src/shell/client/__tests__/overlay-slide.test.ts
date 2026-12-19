import { Platform } from 'react-native';
import { overlaySlideAnimation, resolveOverlayCloseAction, shouldCommitOverlayClose } from '../overlay-slide';

jest.mock('react-native', () => ({
  Easing: { cubic: 'cubic', out: (value: unknown) => value },
  Platform: { OS: 'android' },
}));

describe('overlaySlideAnimation', () => {
  it('drives the overlay slide on the native thread on Android', () => {
    expect(overlaySlideAnimation(0).useNativeDriver).toBe(true);
    expect(overlaySlideAnimation(390).toValue).toBe(390);
  });

  it('keeps the JS driver on web, where the native driver is unavailable', () => {
    (Platform as { OS: string }).OS = 'web';
    expect(overlaySlideAnimation(0).useNativeDriver).toBe(false);
  });
});

describe('resolveOverlayCloseAction', () => {
  it('keeps routineDay mounted and animates home when opened from the Rutina tab (#212)', () => {
    expect(resolveOverlayCloseAction({ current: 'routineDay', hasSelectedDay: true, listOrigin: null })).toEqual({
      kind: 'animate-home',
    });
  });

  it('returns to the origin list overlay when routineDay or scheduledTest came from a list', () => {
    expect(resolveOverlayCloseAction({ current: 'routineDay', hasSelectedDay: true, listOrigin: 'calendar' })).toEqual({
      clear: 'day',
      kind: 'to-overlay',
      nextOverlay: 'calendar',
    });
    expect(resolveOverlayCloseAction({ current: 'routineDay', hasSelectedDay: true, listOrigin: 'planning' })).toEqual({
      clear: 'day',
      kind: 'to-overlay',
      nextOverlay: 'planning',
    });
    expect(resolveOverlayCloseAction({ current: 'scheduledTest', hasSelectedDay: false, listOrigin: 'routine' })).toEqual({
      clear: 'scheduledTest',
      kind: 'to-overlay',
      nextOverlay: 'routine',
    });
    expect(resolveOverlayCloseAction({ current: 'scheduledTest', hasSelectedDay: false, listOrigin: null })).toEqual({
      kind: 'animate-home',
    });
  });

  it('handles session close precedence and regular overlays', () => {
    expect(resolveOverlayCloseAction({ current: 'session', hasSelectedDay: true, listOrigin: 'routine' })).toEqual({
      clear: 'session',
      kind: 'to-overlay',
      nextOverlay: 'routineDay',
    });
    expect(resolveOverlayCloseAction({ current: 'session', hasSelectedDay: false, listOrigin: 'routine' })).toEqual({
      clear: 'session',
      kind: 'to-overlay',
      nextOverlay: 'routine',
    });
    expect(resolveOverlayCloseAction({ current: 'session', hasSelectedDay: false, listOrigin: null })).toEqual({
      kind: 'animate-home',
    });
    expect(resolveOverlayCloseAction({ current: 'profile', hasSelectedDay: false, listOrigin: null })).toEqual({
      kind: 'animate-home',
    });
  });
});

describe('shouldCommitOverlayClose', () => {
  it('commits when no newer transition superseded the close and skips stale callbacks (#212)', () => {
    expect(shouldCommitOverlayClose(3, 3)).toBe(true);
    expect(shouldCommitOverlayClose(4, 3)).toBe(false);
  });
});
