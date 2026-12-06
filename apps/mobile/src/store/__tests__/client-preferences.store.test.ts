import {
  clampVolume,
  CLIENT_PREFERENCES_STORAGE_KEY,
  createClientPreferencesStore,
  DEFAULT_CLIENT_PREFERENCES,
  mergePersistedPreferences,
  migrateLegacyRestPreferences,
} from '../client-preferences.store';

function makeMemoryStorage(initial?: Record<string, string>) {
  const map = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

describe('client-preferences.store', () => {
  it('initializes with expected defaults', () => {
    const store = createClientPreferencesStore(makeMemoryStorage());
    expect(store.getState()).toMatchObject(DEFAULT_CLIENT_PREFERENCES);
  });

  it('clamps volume between 0 and 1 and updates setters', () => {
    const store = createClientPreferencesStore(makeMemoryStorage());
    store.getState().setRestSoundVolume(1.5);
    expect(store.getState().restSoundVolume).toBe(1);
    store.getState().setRestSoundVolume(-0.4);
    expect(store.getState().restSoundVolume).toBe(0);
    store.getState().setRestSoundVolume(0.45);
    expect(store.getState().restSoundVolume).toBe(0.45);
    expect(clampVolume(Number.NaN)).toBe(DEFAULT_CLIENT_PREFERENCES.restSoundVolume);

    store.getState().setRestSound('gong');
    store.getState().setRestShiftSeconds(30);
    store.getState().setDefaultRestSeconds(90);
    store.getState().setLanguage('en');
    store.getState().setWeekStart('sun');
    store.getState().setKeepScreenAwake(false);
    store.getState().setRestCountdownBeeps(true);
    store.getState().setWeightUnit('lb');
    store.getState().setDistanceUnit('mi');

    expect(store.getState().restSound).toBe('gong');
    expect(store.getState().restShiftSeconds).toBe(30);
    expect(store.getState().defaultRestSeconds).toBe(90);
    expect(store.getState().language).toBe('en');
    expect(store.getState().weekStart).toBe('sun');
    expect(store.getState().keepScreenAwake).toBe(false);
    expect(store.getState().restCountdownBeeps).toBe(true);
    expect(store.getState().weightUnit).toBe('lb');
    expect(store.getState().distanceUnit).toBe('mi');
  });

  it('defaults units to metric and falls back when persisted v1 state omits or corrupts them', () => {
    const storage = makeMemoryStorage({
      [CLIENT_PREFERENCES_STORAGE_KEY]: JSON.stringify({
        state: { autoStartRest: false, language: 'en' },
        version: 1,
      }),
    });
    const store = createClientPreferencesStore(storage);
    expect(store.getState().weightUnit).toBe('kg');
    expect(store.getState().distanceUnit).toBe('km');
    expect(store.getState().language).toBe('en');

    const merged = mergePersistedPreferences({ distanceUnit: 'yards', weightUnit: 'stones' }, store.getState());
    expect(merged.weightUnit).toBe('kg');
    expect(merged.distanceUnit).toBe('km');
  });

  it('persists and rehydrates imperial unit selections', () => {
    const storage = makeMemoryStorage();
    const first = createClientPreferencesStore(storage);
    first.getState().setWeightUnit('lb');
    first.getState().setDistanceUnit('mi');

    const second = createClientPreferencesStore(storage);
    expect(second.getState().weightUnit).toBe('lb');
    expect(second.getState().distanceUnit).toBe('mi');
  });

  it('migrates legacy autoStartRest preference once and removes the old key', async () => {
    const storage = makeMemoryStorage({
      'trainerpro.mobile.rest-preferences': JSON.stringify({ state: { autoStartRest: false }, version: 1 }),
    });
    const apply = jest.fn();
    const migrated = await migrateLegacyRestPreferences(storage, apply);
    expect(migrated).toBe(true);
    expect(apply).toHaveBeenCalledWith(false);
    expect(storage.getItem('trainerpro.mobile.rest-preferences')).toBeNull();
  });
});
