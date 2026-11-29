import { create } from 'zustand';
import { createJSONStorage, persist, type PersistOptions } from 'zustand/middleware';
import { createAuthStateStorage } from '../data/auth-storage';
import {
  writeTodayCheckin,
  type DailyCheckinEntries,
  type MorningCheckinScores,
} from '../screens/client/daily-checkin.utils';
import {
  checkinQueueKey,
  migrateDailyCheckinQueue,
  type PendingCheckin,
  type PendingCheckins,
} from '../data/offline/daily-checkin-queue';

type DailyCheckinState = {
  dismissToday: (userId: string, date: string) => void;
  entries: DailyCheckinEntries;
  pending: PendingCheckins;
  persistPending: () => Promise<void>;
  acknowledge: (key: string, expected: PendingCheckin) => Promise<void>;
  saveToday: (userId: string, date: string, scores: MorningCheckinScores) => Promise<void>;
};

type PersistedDailyCheckin = {
  entries: DailyCheckinEntries;
  pending: PendingCheckins;
};

const STORAGE_KEY = 'trainerpro.mobile.daily-checkin';
const storage = createAuthStateStorage();
let lastWrite = Promise.resolve();

// Serialize secure-storage writes so an older snapshot cannot replace a newer queue.
const durableStorage = {
  getItem: (name: string) => storage.getItem(name),
  removeItem: (name: string) => storage.removeItem(name),
  setItem: (name: string, value: string) => {
    lastWrite = lastWrite
      .catch(() => undefined)
      .then(async () => {
        await storage.setItem(name, value);
      });
    void lastWrite.catch(() => undefined);
    return lastWrite;
  },
};

const dailyCheckinPersistOptions: PersistOptions<DailyCheckinState, PersistedDailyCheckin> = {
  migrate: (persisted) => migrateDailyCheckinQueue(persisted),
  name: STORAGE_KEY,
  partialize: (state) => ({ entries: state.entries, pending: state.pending }),
  storage: createJSONStorage(() => durableStorage),
  version: 2,
};

export const useDailyCheckinStore = create<DailyCheckinState>()(
  persist(
    (set) => ({
      entries: {},
      pending: {},
      dismissToday: (userId, date) => set((state) => ({ entries: writeTodayCheckin(state.entries, userId, date, null) })),
      saveToday: async (userId, date, scores) => {
        set((state) => ({
          entries: writeTodayCheckin(state.entries, userId, date, scores),
          pending: { ...state.pending, [checkinQueueKey(userId, date)]: { userId, date, scores } },
        }));
        await lastWrite;
      },
      persistPending: async () => {
        set({});
        await lastWrite;
      },
      acknowledge: async (key, expected) => {
        set((state) => {
          if (state.pending[key] !== expected) return state;
          const pending = { ...state.pending };
          delete pending[key];
          return { pending };
        });
        await lastWrite;
      },
    }),
    dailyCheckinPersistOptions,
  ),
);
