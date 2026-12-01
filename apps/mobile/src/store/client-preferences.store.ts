import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { createAppStateStorage } from '../data/app-storage';
import type {
  AppLanguage,
  DefaultRestOption,
  RestShiftOption,
  RestSoundId,
  WeekStartDay,
} from '../features/timers/rest-sound.types';

export const CLIENT_PREFERENCES_STORAGE_KEY = 'trainerpro.mobile.client-preferences';
const LEGACY_REST_PREFERENCES_KEY = 'trainerpro.mobile.rest-preferences';

export type ClientPreferencesValues = {
  autoStartRest: boolean;
  restSound: RestSoundId;
  restSoundVolume: number;
  restMixWithMusic: boolean;
  restCountdownBeeps: boolean;
  restVibration: boolean;
  restBackgroundNotice: boolean;
  restShiftSeconds: RestShiftOption;
  defaultRestSeconds: DefaultRestOption;
  keepScreenAwake: boolean;
  language: AppLanguage;
  weekStart: WeekStartDay;
  pushNotificationsEnabled: boolean;
};

export type ClientPreferencesState = ClientPreferencesValues & {
  setAutoStartRest: (value: boolean) => void;
  setRestSound: (value: RestSoundId) => void;
  setRestSoundVolume: (value: number) => void;
  setRestMixWithMusic: (value: boolean) => void;
  setRestCountdownBeeps: (value: boolean) => void;
  setRestVibration: (value: boolean) => void;
  setRestBackgroundNotice: (value: boolean) => void;
  setRestShiftSeconds: (value: RestShiftOption) => void;
  setDefaultRestSeconds: (value: DefaultRestOption) => void;
  setKeepScreenAwake: (value: boolean) => void;
  setLanguage: (value: AppLanguage) => void;
  setWeekStart: (value: WeekStartDay) => void;
  setPushNotificationsEnabled: (value: boolean) => void;
};

export const DEFAULT_CLIENT_PREFERENCES: ClientPreferencesValues = {
  autoStartRest: true,
  defaultRestSeconds: 0,
  keepScreenAwake: true,
  language: 'es',
  pushNotificationsEnabled: true,
  restBackgroundNotice: true,
  restCountdownBeeps: false,
  restMixWithMusic: true,
  restShiftSeconds: 15,
  restSound: 'bell',
  restSoundVolume: 0.85,
  restVibration: true,
  weekStart: 'mon',
};

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_CLIENT_PREFERENCES.restSoundVolume;
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

export function createClientPreferencesStore(storage: StateStorage) {
  const store = create<ClientPreferencesState>()(
    persist(
      (set) => ({
        ...DEFAULT_CLIENT_PREFERENCES,
        setAutoStartRest: (value) => set({ autoStartRest: value }),
        setDefaultRestSeconds: (value) => set({ defaultRestSeconds: value }),
        setKeepScreenAwake: (value) => set({ keepScreenAwake: value }),
        setLanguage: (value) => set({ language: value }),
        setPushNotificationsEnabled: (value) => set({ pushNotificationsEnabled: value }),
        setRestBackgroundNotice: (value) => set({ restBackgroundNotice: value }),
        setRestCountdownBeeps: (value) => set({ restCountdownBeeps: value }),
        setRestMixWithMusic: (value) => set({ restMixWithMusic: value }),
        setRestShiftSeconds: (value) => set({ restShiftSeconds: value }),
        setRestSound: (value) => set({ restSound: value }),
        setRestSoundVolume: (value) => set({ restSoundVolume: clampVolume(value) }),
        setRestVibration: (value) => set({ restVibration: value }),
        setWeekStart: (value) => set({ weekStart: value }),
      }),
      {
        name: CLIENT_PREFERENCES_STORAGE_KEY,
        partialize: (state): ClientPreferencesValues => ({
          autoStartRest: state.autoStartRest,
          defaultRestSeconds: state.defaultRestSeconds,
          keepScreenAwake: state.keepScreenAwake,
          language: state.language,
          pushNotificationsEnabled: state.pushNotificationsEnabled,
          restBackgroundNotice: state.restBackgroundNotice,
          restCountdownBeeps: state.restCountdownBeeps,
          restMixWithMusic: state.restMixWithMusic,
          restShiftSeconds: state.restShiftSeconds,
          restSound: state.restSound,
          restSoundVolume: state.restSoundVolume,
          restVibration: state.restVibration,
          weekStart: state.weekStart,
        }),
        storage: createJSONStorage(() => storage),
        version: 1,
      },
    ),
  );
  void migrateLegacyRestPreferences(storage, store.getState().setAutoStartRest);
  return store;
}

export async function migrateLegacyRestPreferences(
  storage: StateStorage,
  applyAutoStart: (value: boolean) => void,
): Promise<boolean> {
  try {
    const existingNew = await storage.getItem(CLIENT_PREFERENCES_STORAGE_KEY);
    const legacyRaw = await storage.getItem(LEGACY_REST_PREFERENCES_KEY);
    if (!legacyRaw) return false;
    if (!existingNew) {
      const parsed = JSON.parse(legacyRaw) as { state?: { autoStartRest?: unknown } };
      if (typeof parsed?.state?.autoStartRest === 'boolean') {
        applyAutoStart(parsed.state.autoStartRest);
      }
    }
    await storage.removeItem(LEGACY_REST_PREFERENCES_KEY);
    return true;
  } catch {
    return false;
  }
}

export const useClientPreferencesStore = createClientPreferencesStore(createAppStateStorage());
