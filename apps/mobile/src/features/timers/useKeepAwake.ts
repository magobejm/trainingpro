import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useClientPreferencesStore } from '../../store/client-preferences.store';

const WORKOUT_WAKE_TAG = 'trainerpro-workout';

type WakeLockSentinelLike = {
  release: () => Promise<void>;
};

type NavigatorWithWakeLock = Navigator & {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
};

export function useWorkoutKeepAwake(active: boolean): void {
  const enabled = useClientPreferencesStore((state) => state.keepScreenAwake);
  const shouldKeepAwake = active && enabled;

  useEffect(() => {
    if (!shouldKeepAwake) return undefined;
    if (Platform.OS === 'web') {
      return acquireWebWakeLock();
    }
    return acquireNativeWakeLock();
  }, [shouldKeepAwake]);
}

function acquireNativeWakeLock(): () => void {
  let cancelled = false;
  void import('expo-keep-awake')
    .then((mod) => {
      if (!cancelled) {
        return mod.activateKeepAwakeAsync(WORKOUT_WAKE_TAG);
      }
      return undefined;
    })
    .catch(() => undefined);
  return () => {
    cancelled = true;
    void import('expo-keep-awake').then((mod) => mod.deactivateKeepAwake(WORKOUT_WAKE_TAG)).catch(() => undefined);
  };
}

function acquireWebWakeLock(): () => void {
  if (typeof navigator === 'undefined' || typeof document === 'undefined') {
    return () => undefined;
  }
  const nav = navigator as NavigatorWithWakeLock;
  if (!nav.wakeLock || typeof nav.wakeLock.request !== 'function') {
    return () => undefined;
  }
  let sentinel: WakeLockSentinelLike | null = null;
  let disposed = false;

  const requestLock = () => {
    if (disposed || document.visibilityState !== 'visible') return;
    void nav.wakeLock
      ?.request('screen')
      .then((lock) => {
        if (disposed) {
          void lock.release().catch(() => undefined);
          return;
        }
        sentinel = lock;
      })
      .catch(() => undefined);
  };

  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      requestLock();
    }
  };

  requestLock();
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    disposed = true;
    document.removeEventListener('visibilitychange', onVisibility);
    if (sentinel) {
      void sentinel.release().catch(() => undefined);
      sentinel = null;
    }
  };
}
