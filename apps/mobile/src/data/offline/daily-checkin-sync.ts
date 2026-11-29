import { createApiClient } from '../api-client';
import { useAuthStore } from '../../store/auth.store';
import { useDailyCheckinStore } from '../../store/daily-checkin.store';
import type { PendingCheckin } from './daily-checkin-queue';

const inFlight = new Map<string, Promise<void>>();

export function requestDailyCheckinFlush(): Promise<void> {
  const auth = useAuthStore.getState();
  if (!auth.userId || auth.status !== 'signedIn' || auth.activeRole !== 'client' || !auth.accessToken) {
    return Promise.resolve();
  }
  if (!useDailyCheckinStore.persist.hasHydrated()) return Promise.resolve();
  const current = inFlight.get(auth.userId);
  if (current) return current;
  const userId = auth.userId;
  const run = Promise.resolve()
    .then(() => flush(userId))
    .catch(() => undefined)
    .finally(() => inFlight.delete(userId));
  inFlight.set(userId, run);
  return run;
}

async function flush(userId: string): Promise<void> {
  const store = useDailyCheckinStore;
  const pending = Object.entries(store.getState().pending)
    .filter(([, entry]) => entry.userId === userId)
    .sort(([, a], [, b]) => a.date.localeCompare(b.date));
  if (!pending.length) return;
  // Sending starts only after the complete queue has reached persistent storage.
  await store.getState().persistPending();
  for (const [key, entry] of pending) {
    const auth = useAuthStore.getState();
    if (auth.userId !== userId || auth.status !== 'signedIn' || auth.activeRole !== 'client' || !auth.accessToken) return;
    if (store.getState().pending[key] !== entry) continue;
    await sendCheckin(auth.accessToken, entry);
    await store.getState().acknowledge(key, entry);
  }
}

async function sendCheckin(accessToken: string, entry: PendingCheckin): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    await createApiClient({ accessToken, activeRole: 'client', signal: controller.signal }).post('/clients/me/checkins', {
      date: entry.date,
      ...entry.scores,
    });
  } finally {
    clearTimeout(timer);
  }
}
