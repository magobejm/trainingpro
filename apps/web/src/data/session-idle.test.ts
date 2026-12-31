import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetAuthStorageForTests, setAuthPersistenceMode } from './auth-storage';
import {
  SESSION_ACTIVITY_KEY,
  SESSION_IDLE_MS,
  clearLastActivity,
  isSessionIdle,
  readLastActivity,
  writeLastActivity,
} from './session-idle';
import { clearSessionExpired, markSessionExpired, readSessionExpired } from './session-end';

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

describe('session idle', () => {
  beforeEach(() => {
    resetAuthStorageForTests();
    vi.stubGlobal('localStorage', createFakeStorage());
    vi.stubGlobal('sessionStorage', createFakeStorage());
    clearSessionExpired();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps the session inside the eight hour window', () => {
    const started = 1_000_000;
    expect(isSessionIdle(started, started + SESSION_IDLE_MS - 1)).toBe(false);
  });

  it('expires the session after eight hours without activity', () => {
    const started = 1_000_000;
    expect(isSessionIdle(started, started + SESSION_IDLE_MS)).toBe(true);
  });

  it('does not expire when the activity mark is missing', () => {
    expect(isSessionIdle(null, Date.now())).toBe(false);
  });

  it('stores the activity mark in the same persistence mode as the session', () => {
    writeLastActivity(42);
    expect(readLastActivity()).toBe(42);
    expect(localStorage.getItem(SESSION_ACTIVITY_KEY)).toBe('42');

    setAuthPersistenceMode('session');
    writeLastActivity(84);
    expect(sessionStorage.getItem(SESSION_ACTIVITY_KEY)).toBe('84');
    expect(localStorage.getItem(SESSION_ACTIVITY_KEY)).toBeNull();
  });

  it('clears the activity mark', () => {
    writeLastActivity(42);
    clearLastActivity();
    expect(readLastActivity()).toBeNull();
  });

  it('keeps the expired-session flag that the login screen reads', () => {
    expect(readSessionExpired()).toBe(false);
    markSessionExpired();
    expect(readSessionExpired()).toBe(true);
  });
});
