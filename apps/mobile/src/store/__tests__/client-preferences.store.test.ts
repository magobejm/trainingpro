import {
  clampVolume,
  CLIENT_PREFERENCES_STORAGE_KEY,
  createClientPreferencesStore,
  DEFAULT_CLIENT_PREFERENCES,
  isThemeMode,
  mergePersistedPreferences,
  migrateLegacyRestPreferences,
  type ThemeMode,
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
    expect(store.getState().themeMode).toBe('system');
    expect(store.getState().cardView).toBe(false);
  });

  it('clamps volume between 0 and 1 and updates setters including themeMode', () => {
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
    store.getState().setThemeMode('dark');
    store.getState().setCardView(true);

    expect(store.getState().restSound).toBe('gong');
    expect(store.getState().restShiftSeconds).toBe(30);
    expect(store.getState().defaultRestSeconds).toBe(90);
    expect(store.getState().language).toBe('en');
    expect(store.getState().weekStart).toBe('sun');
    expect(store.getState().keepScreenAwake).toBe(false);
    expect(store.getState().restCountdownBeeps).toBe(true);
    expect(store.getState().weightUnit).toBe('lb');
    expect(store.getState().distanceUnit).toBe('mi');
    expect(store.getState().themeMode).toBe('dark');
    expect(store.getState().cardView).toBe(true);

    store.getState().setThemeMode('system');
    expect(store.getState().themeMode).toBe('system');
    store.getState().setThemeMode('invalid' as ThemeMode);
    expect(store.getState().themeMode).toBe('system');
  });

  it('validates theme modes via isThemeMode', () => {
    expect(isThemeMode('light')).toBe(true);
    expect(isThemeMode('dark')).toBe(true);
    expect(isThemeMode('system')).toBe(true);
    expect(isThemeMode('auto')).toBe(false);
    expect(isThemeMode(null)).toBe(false);
    expect(isThemeMode(undefined)).toBe(false);
    expect(isThemeMode(42)).toBe(false);
  });

  it('defaults units and themeMode when persisted v1 state omits or corrupts them', () => {
    const storage = makeMemoryStorage({
      [CLIENT_PREFERENCES_STORAGE_KEY]: JSON.stringify({
        state: { autoStartRest: false, language: 'en' },
        version: 1,
      }),
    });
    const store = createClientPreferencesStore(storage);
    expect(store.getState().weightUnit).toBe('kg');
    expect(store.getState().distanceUnit).toBe('km');
    expect(store.getState().themeMode).toBe('system');
    expect(store.getState().language).toBe('en');
    expect(store.getState().cardView).toBe(false);

    const merged = mergePersistedPreferences(
      { cardView: 'yes' as unknown as boolean, distanceUnit: 'yards', themeMode: 'neon', weightUnit: 'stones' },
      store.getState(),
    );
    expect(merged.weightUnit).toBe('kg');
    expect(merged.distanceUnit).toBe('km');
    expect(merged.themeMode).toBe('system');
    expect(merged.cardView).toBe(false);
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

describe('client-preferences.store theme default', () => {
  it('moves the old default light to the system theme but keeps a chosen light', () => {
    const legacy = createClientPreferencesStore(
      makeMemoryStorage({
        [CLIENT_PREFERENCES_STORAGE_KEY]: JSON.stringify({ state: { themeMode: 'light' }, version: 1 }),
      }),
    );
    expect(legacy.getState().themeMode).toBe('system');

    const chosen = createClientPreferencesStore(makeMemoryStorage());
    chosen.getState().setThemeMode('light');
    expect(chosen.getState().themeModeChosen).toBe(true);
    const storage = makeMemoryStorage({
      [CLIENT_PREFERENCES_STORAGE_KEY]: JSON.stringify({ state: { themeMode: 'light', themeModeChosen: true }, version: 1 }),
    });
    expect(createClientPreferencesStore(storage).getState().themeMode).toBe('light');
  });

  it('persists and rehydrates imperial unit, themeMode and cardView selections', () => {
    const storage = makeMemoryStorage();
    const first = createClientPreferencesStore(storage);
    first.getState().setWeightUnit('lb');
    first.getState().setDistanceUnit('mi');
    first.getState().setThemeMode('dark');
    first.getState().setCardView(true);

    const second = createClientPreferencesStore(storage);
    expect(second.getState().weightUnit).toBe('lb');
    expect(second.getState().distanceUnit).toBe('mi');
    expect(second.getState().themeMode).toBe('dark');
    expect(second.getState().cardView).toBe(true);

    second.getState().setThemeMode('system');
    const third = createClientPreferencesStore(storage);
    expect(third.getState().themeMode).toBe('system');
  });
});
