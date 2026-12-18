import { useMemo } from 'react';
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
import { isThemeMode, type ThemeMode } from '../theme/light';
import {
  isDistanceUnit,
  isWeightUnit,
  METRIC_UNITS,
  type DistanceUnit,
  type UnitPreferences,
  type WeightUnit,
} from '../utils/units';

export { isThemeMode, type ThemeMode };
export type { DistanceUnit, UnitPreferences, WeightUnit };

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
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  themeMode: ThemeMode;
  /** True cuando la persona eligio el tema en Herramientas; sin eso se sigue el del sistema. */
  themeModeChosen: boolean;
  cardView: boolean;
};

export type ClientPreferencesState = ClientPreferencesValues & {
  setAutoStartRest: (value: boolean) => void;
  setCardView: (value: boolean) => void;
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
  setWeightUnit: (value: WeightUnit) => void;
  setDistanceUnit: (value: DistanceUnit) => void;
  setThemeMode: (value: ThemeMode) => void;
};

export const DEFAULT_CLIENT_PREFERENCES: ClientPreferencesValues = {
  autoStartRest: true,
  cardView: false,
  defaultRestSeconds: 0,
  distanceUnit: METRIC_UNITS.distanceUnit,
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
  themeMode: 'system',
  themeModeChosen: false,
  weekStart: 'mon',
  weightUnit: METRIC_UNITS.weightUnit,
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
        setCardView: (value) => set({ cardView: Boolean(value) }),
        setDefaultRestSeconds: (value) => set({ defaultRestSeconds: value }),
        setDistanceUnit: (value) => set({ distanceUnit: isDistanceUnit(value) ? value : METRIC_UNITS.distanceUnit }),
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
        setThemeMode: (value) =>
          set({ themeMode: isThemeMode(value) ? value : DEFAULT_CLIENT_PREFERENCES.themeMode, themeModeChosen: true }),
        setWeekStart: (value) => set({ weekStart: value }),
        setWeightUnit: (value) => set({ weightUnit: isWeightUnit(value) ? value : METRIC_UNITS.weightUnit }),
      }),
      {
        name: CLIENT_PREFERENCES_STORAGE_KEY,
        partialize: (state): ClientPreferencesValues => ({
          autoStartRest: state.autoStartRest,
          cardView: state.cardView,
          defaultRestSeconds: state.defaultRestSeconds,
          distanceUnit: state.distanceUnit,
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
          themeMode: state.themeMode,
          themeModeChosen: state.themeModeChosen,
          weekStart: state.weekStart,
          weightUnit: state.weightUnit,
        }),
        merge: (persisted, current) => mergePersistedPreferences(persisted, current),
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

/**
 * Shallow-merges persisted v1 state into the current state, keeping backwards compatibility:
 * snapshots saved before units or themeMode existed (or with corrupt values) fall back to defaults.
 */
export function mergePersistedPreferences(persisted: unknown, current: ClientPreferencesState): ClientPreferencesState {
  const saved = persisted && typeof persisted === 'object' ? (persisted as Partial<ClientPreferencesValues>) : {};
  return {
    ...current,
    ...saved,
    cardView: saved.cardView === true,
    distanceUnit: isDistanceUnit(saved.distanceUnit) ? saved.distanceUnit : current.distanceUnit,
    themeMode: mergeThemeMode(saved, current),
    themeModeChosen: saved.themeModeChosen === true,
    weightUnit: isWeightUnit(saved.weightUnit) ? saved.weightUnit : current.weightUnit,
  };
}

/** Las instalaciones antiguas guardaron light por defecto, sin que nadie lo eligiera: pasan a seguir el sistema. */
function mergeThemeMode(saved: Partial<ClientPreferencesValues>, current: ClientPreferencesState): ThemeMode {
  if (!isThemeMode(saved.themeMode)) return current.themeMode;
  if (saved.themeMode === 'light' && saved.themeModeChosen !== true) return DEFAULT_CLIENT_PREFERENCES.themeMode;
  return saved.themeMode;
}

export function selectUnitPreferences(state: Pick<ClientPreferencesValues, 'distanceUnit' | 'weightUnit'>): UnitPreferences {
  return {
    distanceUnit: isDistanceUnit(state.distanceUnit) ? state.distanceUnit : METRIC_UNITS.distanceUnit,
    weightUnit: isWeightUnit(state.weightUnit) ? state.weightUnit : METRIC_UNITS.weightUnit,
  };
}

export const useClientPreferencesStore = createClientPreferencesStore(createAppStateStorage());

/** Current unit preferences outside React (pure helpers default to this). */
export function getActiveUnits(): UnitPreferences {
  return selectUnitPreferences(useClientPreferencesStore.getState());
}

/** Reactive unit preferences for components; re-renders only when a unit changes. */
export function useUnitPreferences(): UnitPreferences {
  const weightUnit = useClientPreferencesStore((state) => state.weightUnit);
  const distanceUnit = useClientPreferencesStore((state) => state.distanceUnit);
  return useMemo(() => selectUnitPreferences({ distanceUnit, weightUnit }), [distanceUnit, weightUnit]);
}
