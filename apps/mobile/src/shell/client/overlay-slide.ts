import { Easing, Platform } from 'react-native';
import { SLIDE_MS, type OverlayId } from './client-shell.constants';

export type ListOverlay = Extract<OverlayId, 'calendar' | 'planning' | 'routine'>;

export type OverlayCloseAction =
  | { kind: 'animate-home' }
  | { clear: 'day' | 'scheduledTest' | 'session'; kind: 'to-overlay'; nextOverlay: OverlayId };

export function overlaySlideAnimation(toValue: number): {
  duration: number;
  easing: (value: number) => number;
  toValue: number;
  useNativeDriver: boolean;
} {
  return {
    duration: SLIDE_MS,
    easing: Easing.out(Easing.cubic),
    toValue,
    useNativeDriver: Platform.OS !== 'web',
  };
}

export function resolveOverlayCloseAction(input: {
  current: OverlayId;
  hasSelectedDay: boolean;
  listOrigin: ListOverlay | null;
}): OverlayCloseAction {
  if (input.current === 'session') {
    if (input.hasSelectedDay) {
      return { clear: 'session', kind: 'to-overlay', nextOverlay: 'routineDay' };
    }
    if (input.listOrigin) {
      return { clear: 'session', kind: 'to-overlay', nextOverlay: input.listOrigin };
    }
    return { kind: 'animate-home' };
  }
  if (input.current === 'routineDay' && input.listOrigin) {
    return { clear: 'day', kind: 'to-overlay', nextOverlay: input.listOrigin };
  }
  if (input.current === 'scheduledTest' && input.listOrigin) {
    return { clear: 'scheduledTest', kind: 'to-overlay', nextOverlay: input.listOrigin };
  }
  return { kind: 'animate-home' };
}

/**
 * Only skip closing when a newer transition superseded the in-flight slide-out.
 * Native driver animations can report `finished: false` when interrupted or torn down.
 */
export function shouldCommitOverlayClose(activeToken: number, closeToken: number): boolean {
  return activeToken === closeToken;
}
