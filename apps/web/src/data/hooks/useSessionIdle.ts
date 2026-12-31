import { useEffect } from 'react';
import { createSupabaseClient } from '../supabase-client';
import { markSessionExpired } from '../session-end';
import {
  SESSION_ACTIVITY_KEY,
  clearLastActivity,
  isSessionIdle,
  readLastActivity,
  writeLastActivity,
} from '../session-idle';
import { useAuthStore } from '../../store/auth.store';

const CHECK_MS = 60_000;

export function useSessionIdle(active: boolean): void {
  const clearSession = useAuthStore((state) => state.clearSession);

  useEffect(() => {
    if (!active) return undefined;
    const expire = () => expireIdleSession(clearSession);
    const touch = () => touchOrExpire(expire);
    if (readLastActivity() == null) writeLastActivity(Date.now());
    else if (isSessionIdle(readLastActivity(), Date.now())) expire();

    const onActivity = () => touch();
    const onVisible = () => {
      if (document.visibilityState === 'visible') touch();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === SESSION_ACTIVITY_KEY) touch();
    };
    window.addEventListener('pointerdown', onActivity);
    window.addEventListener('keydown', onActivity);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('storage', onStorage);
    const timer = window.setInterval(() => {
      if (isSessionIdle(readLastActivity(), Date.now())) expire();
    }, CHECK_MS);
    return () => {
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('storage', onStorage);
      window.clearInterval(timer);
    };
  }, [active, clearSession]);
}

function touchOrExpire(expire: () => void): void {
  if (isSessionIdle(readLastActivity(), Date.now())) {
    expire();
    return;
  }
  writeLastActivity(Date.now());
}

function expireIdleSession(clearSession: () => void): void {
  markSessionExpired();
  clearLastActivity();
  void createSupabaseClient().auth.signOut();
  clearSession();
}
