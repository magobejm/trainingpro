import { webAuthStorage } from './auth-storage';

export const SESSION_IDLE_MS = 8 * 60 * 60 * 1000;
export const SESSION_ACTIVITY_KEY = 'trainerpro.web.auth.lastActivity';

export function isSessionIdle(lastActivityAt: number | null, now: number, idleMs = SESSION_IDLE_MS): boolean {
  if (lastActivityAt == null || !Number.isFinite(lastActivityAt)) return false;
  return now - lastActivityAt >= idleMs;
}

export function readLastActivity(): number | null {
  const raw = webAuthStorage.getItem(SESSION_ACTIVITY_KEY);
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function writeLastActivity(now: number): void {
  webAuthStorage.setItem(SESSION_ACTIVITY_KEY, String(now));
}

export function clearLastActivity(): void {
  webAuthStorage.removeItem(SESSION_ACTIVITY_KEY);
}
