import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PERSISTENCE_MARKER_KEY, resetAuthStorageForTests, setAuthPersistenceMode } from '../data/auth-storage';

function makeJwt(sub: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub })).toString('base64url');
  return `${header}.${payload}.sig`;
}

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
  vi.resetModules();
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

describe('useAuthStore web storage hardening', () => {
  it('never writes accessToken or sessionHydrated to persisted storage', async () => {
    const { useAuthStore } = await import('./auth.store');
    const token = makeJwt('user-1');

    useAuthStore.getState().setSession(token);
    useAuthStore.getState().setAvailableRoles(['coach', 'admin']);
    useAuthStore.getState().setActiveRole('admin');

    const raw = localMock.getItem('trainerpro.web.auth');
    expect(raw).not.toBeNull();
    const persisted = JSON.parse(raw!) as { state: Record<string, unknown> };
    expect(persisted.state.accessToken).toBeUndefined();
    expect(persisted.state.sessionHydrated).toBeUndefined();
    expect(persisted.state.activeRole).toBe('admin');
    expect(persisted.state.availableRoles).toEqual(['coach', 'admin']);
    expect(persisted.state.userId).toBe('user-1');
  });

  it('preserves role on hydrateSession for the same user and resets roles for another user', async () => {
    const { useAuthStore } = await import('./auth.store');
    useAuthStore.setState({
      accessToken: null,
      activeRole: 'admin',
      availableRoles: ['coach', 'admin'],
      sessionHydrated: false,
      userId: 'user-1',
    });

    useAuthStore.getState().hydrateSession(makeJwt('user-1'));
    expect(useAuthStore.getState().activeRole).toBe('admin');
    expect(useAuthStore.getState().availableRoles).toEqual(['coach', 'admin']);
    expect(useAuthStore.getState().sessionHydrated).toBe(true);

    useAuthStore.getState().hydrateSession(makeJwt('user-2'));
    expect(useAuthStore.getState().activeRole).toBeNull();
    expect(useAuthStore.getState().availableRoles).toEqual([]);
    expect(useAuthStore.getState().userId).toBe('user-2');
  });

  it('scrubs legacy accessToken on store bootstrap and clears all auth storage on clearSession', async () => {
    localMock.setItem(
      'trainerpro.web.auth',
      JSON.stringify({ state: { accessToken: 'old-jwt', activeRole: 'coach', availableRoles: ['coach'] }, version: 0 }),
    );
    localMock.setItem('sb-test-auth-token', 'supa-local');
    setAuthPersistenceMode('session');

    const { useAuthStore } = await import('./auth.store');
    const cleaned = JSON.parse(localMock.getItem('trainerpro.web.auth')!) as { state: Record<string, unknown> };
    expect(cleaned.state.accessToken).toBeUndefined();

    useAuthStore.getState().setSession(makeJwt('user-1'));
    expect(sessionMock.getItem('trainerpro.web.auth')).not.toBeNull();
    expect(sessionMock.getItem(PERSISTENCE_MARKER_KEY)).toBe('session');

    useAuthStore.getState().clearSession();
    expect(localMock.getItem('trainerpro.web.auth')).toBeNull();
    expect(localMock.getItem('sb-test-auth-token')).toBeNull();
    expect(sessionMock.getItem('trainerpro.web.auth')).toBeNull();
    expect(sessionMock.getItem(PERSISTENCE_MARKER_KEY)).toBeNull();
  });
});
