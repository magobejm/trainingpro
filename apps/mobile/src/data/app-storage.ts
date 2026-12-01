import type { StateStorage } from 'zustand/middleware';
import { createAuthStateStorage } from './auth-storage';
import type { KvBackend } from './chunked-storage';

const memoryItems = new Map<string, string>();
const migratedStateKeys = new Set<string>();
const migratedKvKeys = new Set<string>();

export function clearAppMemoryStorageForTests(): void {
  memoryItems.clear();
  migratedStateKeys.clear();
  migratedKvKeys.clear();
}

function isJestWorker(): boolean {
  return (
    typeof process !== 'undefined' &&
    Boolean((process.env as Record<string, string | undefined> | undefined)?.['JEST_WORKER_ID'])
  );
}

export function createAppStateStorage(): StateStorage {
  const browserStorage = readBrowserStorage();
  if (browserStorage) {
    return browserStorage;
  }
  if (isJestWorker()) {
    return createMemoryStateStorage();
  }
  return createNativeAppStateStorage();
}

export function createAppKvBackend(): KvBackend {
  const browserStorage = readBrowserStorage();
  if (browserStorage) {
    return {
      getItem: async (key) => browserStorage.getItem(key),
      removeItem: async (key) => {
        await browserStorage.removeItem(key);
      },
      setItem: async (key, value) => {
        await browserStorage.setItem(key, value);
      },
    };
  }
  if (isJestWorker()) {
    return {
      getItem: async (key) => memoryItems.get(key) ?? null,
      removeItem: async (key) => {
        memoryItems.delete(key);
      },
      setItem: async (key, value) => {
        memoryItems.set(key, value);
      },
    };
  }
  return createNativeAppKvBackend();
}

function readBrowserStorage(): StateStorage | null {
  const storage = (globalThis as { localStorage?: StateStorage }).localStorage;
  if (!storage || typeof storage.getItem !== 'function') {
    return null;
  }
  return storage;
}

function createMemoryStateStorage(): StateStorage {
  return {
    getItem: (name) => memoryItems.get(name) ?? null,
    removeItem: (name) => {
      memoryItems.delete(name);
    },
    setItem: (name, value) => {
      memoryItems.set(name, value);
    },
  };
}

function createNativeAppStateStorage(): StateStorage {
  return {
    getItem: async (key) => {
      const storage = await loadAsyncStorage();
      const value = await storage.getItem(key);
      if (value !== null || migratedStateKeys.has(key)) {
        return value;
      }
      migratedStateKeys.add(key);
      const legacy = await createAuthStateStorage().getItem(key);
      if (legacy === null) {
        return null;
      }
      await storage.setItem(key, legacy);
      await Promise.resolve(createAuthStateStorage().removeItem(key)).catch(() => undefined);
      return legacy;
    },
    removeItem: async (key) => {
      migratedStateKeys.add(key);
      const storage = await loadAsyncStorage();
      await storage.removeItem(key);
      await Promise.resolve(createAuthStateStorage().removeItem(key)).catch(() => undefined);
    },
    setItem: async (key, value) => {
      migratedStateKeys.add(key);
      const storage = await loadAsyncStorage();
      await storage.setItem(key, value);
    },
  };
}

function createNativeAppKvBackend(): KvBackend {
  return {
    getItem: async (key) => {
      const storage = await loadAsyncStorage();
      const value = await storage.getItem(key);
      if (value !== null || migratedKvKeys.has(key)) {
        return value;
      }
      migratedKvKeys.add(key);
      const secureStore = await import('expo-secure-store');
      const legacy = await secureStore.getItemAsync(key).catch(() => null);
      if (legacy === null) {
        return null;
      }
      await storage.setItem(key, legacy);
      await secureStore.deleteItemAsync(key).catch(() => undefined);
      return legacy;
    },
    removeItem: async (key) => {
      migratedKvKeys.add(key);
      const storage = await loadAsyncStorage();
      await storage.removeItem(key);
      const secureStore = await import('expo-secure-store');
      await secureStore.deleteItemAsync(key).catch(() => undefined);
    },
    setItem: async (key, value) => {
      migratedKvKeys.add(key);
      const storage = await loadAsyncStorage();
      await storage.setItem(key, value);
    },
  };
}

async function loadAsyncStorage() {
  const mod = await import('@react-native-async-storage/async-storage');
  return mod.default;
}
