import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAuthStore } from '../../store/auth.store';
import { useDailyCheckinStore } from '../../store/daily-checkin.store';
import { requestDailyCheckinFlush } from '../offline/daily-checkin-sync';

export function useDailyCheckinSync(hydrated: boolean): void {
  const userId = useAuthStore((state) => state.userId);
  const accessToken = useAuthStore((state) => state.accessToken);
  const activeRole = useAuthStore((state) => state.activeRole);
  const status = useAuthStore((state) => state.status);
  useEffect(() => {
    if (!hydrated) return;
    const flush = () => {
      void requestDailyCheckinFlush();
    };
    flush();
    const unsubscribe = useDailyCheckinStore.subscribe(flush);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') flush();
    });
    const browser = globalThis as {
      addEventListener?: (type: string, listener: () => void) => void;
      removeEventListener?: (type: string, listener: () => void) => void;
    };
    browser.addEventListener?.('online', flush);
    const timer = setInterval(flush, 20_000);
    return () => {
      unsubscribe();
      subscription.remove();
      browser.removeEventListener?.('online', flush);
      clearInterval(timer);
    };
  }, [accessToken, activeRole, hydrated, status, userId]);
}
