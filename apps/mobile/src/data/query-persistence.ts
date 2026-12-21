import { persistQueryClient, type PersistedClient, type Persister } from '@tanstack/react-query-persist-client';
import type { QueryClient } from '@tanstack/react-query';
import { createAppStateStorage } from './app-storage';
import { markStartupStep } from './startup-metrics';
import { useAuthStore } from '../store/auth.store';

export const QUERY_CACHE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_PERSISTED_PLAN_DAYS = 12;
const MAX_PERSISTED_CALENDAR_WINDOWS = 4;

export function shouldPersistQuery(queryKey: readonly unknown[]): boolean {
  const [root, scope, kind, extra] = queryKey;
  if (root === 'session') return true;
  if (root !== 'clients' || scope !== 'me') return false;
  if (kind === 'routine' || kind === 'profile') return extra == null;
  if (kind === 'plan-days') return extra !== 'batch';
  if (kind === 'calendar' || kind === 'sessions' || kind === 'neat-logs') return true;
  return kind === 'nutrition' && extra == null;
}

/** Caps plan-days and calendar entries so persisted JSON deserialization stays fast on reopen. */
export function prunePersistedClient(client: PersistedClient): PersistedClient {
  const queries = client.clientState?.queries ?? [];
  const planDays: typeof queries = [];
  const calendars: typeof queries = [];
  const kept: typeof queries = [];

  for (const entry of queries) {
    const [root, scope, kind, extra] = entry.queryKey;
    if (root === 'clients' && scope === 'me' && kind === 'plan-days') {
      if (extra !== 'batch') planDays.push(entry);
      continue;
    }
    if (root === 'clients' && scope === 'me' && kind === 'calendar') {
      calendars.push(entry);
      continue;
    }
    kept.push(entry);
  }

  const byNewest = (a: (typeof queries)[number], b: (typeof queries)[number]) =>
    (b.state?.dataUpdatedAt ?? 0) - (a.state?.dataUpdatedAt ?? 0);

  return {
    ...client,
    clientState: {
      ...client.clientState,
      queries: [
        ...kept,
        ...planDays.sort(byNewest).slice(0, MAX_PERSISTED_PLAN_DAYS),
        ...calendars.sort(byNewest).slice(0, MAX_PERSISTED_CALENDAR_WINDOWS),
      ],
    },
  };
}

/** Devuelve la función para parar y una promesa que se cumple al terminar de restaurar la caché guardada. */
export function startQueryPersistence(
  queryClient: QueryClient,
  userId: string,
): { restored: Promise<void>; stop: () => void } {
  const [unsubscribe, restored] = persistQueryClient({
    dehydrateOptions: { shouldDehydrateQuery: (query) => shouldPersistQuery(query.queryKey) },
    maxAge: QUERY_CACHE_MS,
    persister: createQueryPersister(userId),
    queryClient: queryClient as never,
  });
  return { restored: restored.then(() => undefined).catch(() => undefined), stop: unsubscribe };
}

export async function clearPersistedQueryCache(userId: string | null): Promise<void> {
  if (!userId) return;
  await createAppStateStorage().removeItem(cacheKey(userId));
}

export function persistedUserId(): string | null {
  return useAuthStore.getState().userId;
}

const PERSIST_THROTTLE_MS = 1500;

function createQueryPersister(userId: string): Persister {
  const storage = createAppStateStorage();
  const key = cacheKey(userId);
  let latest: PersistedClient | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const flushLatest = async (): Promise<void> => {
    timer = null;
    const client = latest;
    latest = null;
    if (client) await storage.setItem(key, JSON.stringify(prunePersistedClient(client)));
  };
  return {
    // La caché entera se serializa en cada cambio; se agrupan las escrituras para no frenar el hilo de JS.
    persistClient: async (client: PersistedClient) => {
      latest = client;
      if (!timer) timer = setTimeout(() => void flushLatest().catch(() => undefined), PERSIST_THROTTLE_MS);
    },
    removeClient: async () => {
      if (timer) clearTimeout(timer);
      timer = null;
      latest = null;
      await storage.removeItem(key);
    },
    restoreClient: async () => {
      const startedAt = Date.now();
      const raw = await storage.getItem(key);
      if (!raw) {
        markStartupStep('cache_restore_done', {
          bytes: 0,
          durationMs: Math.max(0, Date.now() - startedAt),
          planDaysCount: 0,
          queryCount: 0,
        });
        return undefined;
      }
      try {
        const parsed = JSON.parse(raw) as PersistedClient;
        const queries = parsed.clientState?.queries ?? [];
        const planDaysCount = queries.filter((entry) => entry.queryKey[2] === 'plan-days').length;
        markStartupStep('cache_restore_done', {
          bytes: raw.length,
          durationMs: Math.max(0, Date.now() - startedAt),
          planDaysCount,
          queryCount: queries.length,
        });
        return parsed;
      } catch {
        await storage.removeItem(key);
        markStartupStep('cache_restore_done', {
          bytes: raw.length,
          durationMs: Math.max(0, Date.now() - startedAt),
          planDaysCount: 0,
          queryCount: 0,
        });
        return undefined;
      }
    },
  };
}

function cacheKey(userId: string): string {
  return `trainerpro.mobile.query.v1.${userId}`;
}
