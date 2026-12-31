import type { SupportedStorage } from '@supabase/supabase-js';
import type { StateStorage } from 'zustand/middleware';

export type AuthPersistenceMode = 'local' | 'session';

export const PERSISTENCE_MARKER_KEY = 'trainerpro.web.auth.persistence';
const SESSION_ACTIVITY_KEY = 'trainerpro.web.auth.lastActivity';

const memoryLocal = new Map<string, string>();
const memorySession = new Map<string, string>();

let persistenceMode: AuthPersistenceMode | null = null;

function readStorageObject(kind: 'localStorage' | 'sessionStorage'): Storage | null {
  try {
    const scope = globalThis as { localStorage?: Storage; sessionStorage?: Storage };
    return scope[kind] ?? null;
  } catch {
    return null;
  }
}

function readFromKind(kind: AuthPersistenceMode, key: string): string | null {
  const storage = readStorageObject(kind === 'local' ? 'localStorage' : 'sessionStorage');
  if (storage) {
    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  }
  return (kind === 'local' ? memoryLocal : memorySession).get(key) ?? null;
}

function writeToKind(kind: AuthPersistenceMode, key: string, value: string): void {
  const storage = readStorageObject(kind === 'local' ? 'localStorage' : 'sessionStorage');
  if (storage) {
    try {
      storage.setItem(key, value);
    } catch {
      /* ignore quota or private mode errors */
    }
    return;
  }
  (kind === 'local' ? memoryLocal : memorySession).set(key, value);
}

function removeFromKind(kind: AuthPersistenceMode, key: string): void {
  const storage = readStorageObject(kind === 'local' ? 'localStorage' : 'sessionStorage');
  if (storage) {
    try {
      storage.removeItem(key);
    } catch {
      /* ignore storage errors */
    }
    return;
  }
  (kind === 'local' ? memoryLocal : memorySession).delete(key);
}

export function getAuthPersistenceMode(): AuthPersistenceMode {
  if (persistenceMode) {
    return persistenceMode;
  }
  return readFromKind('session', PERSISTENCE_MARKER_KEY) === 'session' ? 'session' : 'local';
}

export function setAuthPersistenceMode(mode: AuthPersistenceMode): void {
  persistenceMode = mode;
  if (mode === 'session') {
    writeToKind('session', PERSISTENCE_MARKER_KEY, 'session');
  } else {
    removeFromKind('session', PERSISTENCE_MARKER_KEY);
  }
}

export function clearAuthPersistenceMode(): void {
  persistenceMode = null;
  removeFromKind('session', PERSISTENCE_MARKER_KEY);
}

export function isSupabaseAuthStorageKey(key: string | null): boolean {
  return typeof key === 'string' && key.startsWith('sb-') && key.endsWith('-auth-token');
}

function listStorageKeys(kind: AuthPersistenceMode): string[] {
  const storage = readStorageObject(kind === 'local' ? 'localStorage' : 'sessionStorage');
  if (storage) {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k) keys.push(k);
    }
    return keys;
  }
  return Array.from((kind === 'local' ? memoryLocal : memorySession).keys());
}

/** Purga copias antiguas de `accessToken` dejadas por versiones previas en `localStorage`. */
export function scrubLegacyPersistedAccessToken(storageKey: string): void {
  for (const kind of ['local', 'session'] as const) {
    const raw = readFromKind(kind, storageKey);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as { state?: Record<string, unknown>; version?: unknown };
      if (!parsed.state || !('accessToken' in parsed.state)) continue;
      const cleanState = { ...parsed.state };
      delete cleanState.accessToken;
      delete cleanState.sessionHydrated;
      writeToKind(kind, storageKey, JSON.stringify({ ...parsed, state: cleanState }));
    } catch {
      removeFromKind(kind, storageKey);
    }
  }
}

/** Elimina el estado de autenticación web y cualquier token de Supabase de `localStorage` y `sessionStorage`. */
export function clearAllWebAuthStorage(authStoreKey: string): void {
  for (const kind of ['local', 'session'] as const) {
    removeFromKind(kind, authStoreKey);
    removeFromKind(kind, SESSION_ACTIVITY_KEY);
    for (const key of listStorageKeys(kind)) {
      if (isSupabaseAuthStorageKey(key)) {
        removeFromKind(kind, key);
      }
    }
  }
  clearAuthPersistenceMode();
}

export const webAuthStorage: SupportedStorage & StateStorage = {
  getItem: (key: string): string | null => {
    if (getAuthPersistenceMode() === 'session') {
      return readFromKind('session', key);
    }
    return readFromKind('session', key) ?? readFromKind('local', key);
  },
  setItem: (key: string, value: string): void => {
    const mode = getAuthPersistenceMode();
    if (mode === 'session') {
      writeToKind('session', key, value);
      removeFromKind('local', key);
      return;
    }
    writeToKind('local', key, value);
    removeFromKind('session', key);
  },
  removeItem: (key: string): void => {
    removeFromKind('local', key);
    removeFromKind('session', key);
  },
};

export function resetAuthStorageForTests(): void {
  persistenceMode = null;
  memoryLocal.clear();
  memorySession.clear();
}
