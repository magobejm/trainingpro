import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAllWebAuthStorage,
  clearAuthPersistenceMode,
  getAuthPersistenceMode,
  isSupabaseAuthStorageKey,
  PERSISTENCE_MARKER_KEY,
  resetAuthStorageForTests,
  scrubLegacyPersistedAccessToken,
  setAuthPersistenceMode,
  webAuthStorage,
} from './auth-storage';

function createFakeStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

let localMock: Storage;
let sessionMock: Storage;

beforeEach(() => {
  resetAuthStorageForTests();
  localMock = createFakeStorage();
  sessionMock = createFakeStorage();
  vi.stubGlobal('localStorage', localMock);
  vi.stubGlobal('sessionStorage', sessionMock);
});

afterEach(() => {
  resetAuthStorageForTests();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('webAuthStorage', () => {
  it('writes to localStorage and removes stale sessionStorage copies in local mode', () => {
    sessionMock.setItem('sb-proj-auth-token', 'stale-session');
    setAuthPersistenceMode('local');

    webAuthStorage.setItem('sb-proj-auth-token', 'local-token');

    expect(localMock.getItem('sb-proj-auth-token')).toBe('local-token');
    expect(sessionMock.getItem('sb-proj-auth-token')).toBeNull();
    expect(webAuthStorage.getItem('sb-proj-auth-token')).toBe('local-token');
  });

  it('writes exclusively to sessionStorage and scrubs localStorage in session mode', () => {
    localMock.setItem('sb-proj-auth-token', 'stale-local');
    setAuthPersistenceMode('session');

    webAuthStorage.setItem('sb-proj-auth-token', 'ephemeral-token');

    expect(sessionMock.getItem('sb-proj-auth-token')).toBe('ephemeral-token');
    expect(sessionMock.getItem(PERSISTENCE_MARKER_KEY)).toBe('session');
    expect(localMock.getItem('sb-proj-auth-token')).toBeNull();
    expect(webAuthStorage.getItem('sb-proj-auth-token')).toBe('ephemeral-token');
  });

  it('ignores localStorage tokens when persistence mode is session', () => {
    localMock.setItem('sb-proj-auth-token', 'local-only-token');
    setAuthPersistenceMode('session');

    expect(webAuthStorage.getItem('sb-proj-auth-token')).toBeNull();
  });

  it('preserves session mode across module reload via sessionStorage marker', async () => {
    sessionMock.setItem(PERSISTENCE_MARKER_KEY, 'session');
    sessionMock.setItem('sb-proj-auth-token', 'reloaded-token');
    vi.resetModules();

    const reloaded = await import('./auth-storage');
    expect(reloaded.getAuthPersistenceMode()).toBe('session');
    expect(reloaded.webAuthStorage.getItem('sb-proj-auth-token')).toBe('reloaded-token');
  });

  it('removes keys from both localStorage and sessionStorage', () => {
    localMock.setItem('k1', 'v1');
    sessionMock.setItem('k1', 'v2');

    webAuthStorage.removeItem('k1');

    expect(localMock.getItem('k1')).toBeNull();
    expect(sessionMock.getItem('k1')).toBeNull();
  });

  it('scrubs legacy accessToken from persisted zustand payload while keeping role state', () => {
    localMock.setItem(
      'trainerpro.web.auth',
      JSON.stringify({
        state: {
          accessToken: 'legacy-jwt',
          activeRole: 'coach',
          availableRoles: ['coach', 'admin'],
          sessionHydrated: true,
        },
        version: 0,
      }),
    );

    scrubLegacyPersistedAccessToken('trainerpro.web.auth');

    const cleaned = JSON.parse(localMock.getItem('trainerpro.web.auth')!) as {
      state: Record<string, unknown>;
    };
    expect(cleaned.state.accessToken).toBeUndefined();
    expect(cleaned.state.sessionHydrated).toBeUndefined();
    expect(cleaned.state.activeRole).toBe('coach');
    expect(cleaned.state.availableRoles).toEqual(['coach', 'admin']);
  });

  it('clears auth store key, supabase keys, and persistence marker on clearAllWebAuthStorage', () => {
    setAuthPersistenceMode('session');
    localMock.setItem('trainerpro.web.auth', '{}');
    localMock.setItem('sb-abc-auth-token', 'tok1');
    localMock.setItem('trainerpro.web.auth.lastActivity', '1');
    localMock.setItem('unrelated.key', 'keep-me');
    sessionMock.setItem('trainerpro.web.auth', '{}');
    sessionMock.setItem('sb-abc-auth-token', 'tok2');
    sessionMock.setItem('trainerpro.web.auth.lastActivity', '2');

    clearAllWebAuthStorage('trainerpro.web.auth');

    expect(localMock.getItem('trainerpro.web.auth')).toBeNull();
    expect(localMock.getItem('sb-abc-auth-token')).toBeNull();
    expect(localMock.getItem('trainerpro.web.auth.lastActivity')).toBeNull();
    expect(sessionMock.getItem('trainerpro.web.auth')).toBeNull();
    expect(sessionMock.getItem('sb-abc-auth-token')).toBeNull();
    expect(sessionMock.getItem('trainerpro.web.auth.lastActivity')).toBeNull();
    expect(sessionMock.getItem(PERSISTENCE_MARKER_KEY)).toBeNull();
    expect(localMock.getItem('unrelated.key')).toBe('keep-me');
    expect(getAuthPersistenceMode()).toBe('local');
  });

  it('identifies Supabase auth token keys and falls back to memory in Node', () => {
    expect(isSupabaseAuthStorageKey('sb-xpnaaudzfwnzmmhjarpy-auth-token')).toBe(true);
    expect(isSupabaseAuthStorageKey('trainerpro.web.auth')).toBe(false);
    expect(isSupabaseAuthStorageKey(null)).toBe(false);

    vi.unstubAllGlobals();
    clearAuthPersistenceMode();
    webAuthStorage.setItem('node-key', 'node-val');
    expect(webAuthStorage.getItem('node-key')).toBe('node-val');
    webAuthStorage.removeItem('node-key');
    expect(webAuthStorage.getItem('node-key')).toBeNull();
  });
});
