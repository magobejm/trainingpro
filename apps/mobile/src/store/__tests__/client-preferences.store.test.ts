import {
  clampVolume,
  createClientPreferencesStore,
  DEFAULT_CLIENT_PREFERENCES,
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

    expect(store.getState().restSound).toBe('gong');
    expect(store.getState().restShiftSeconds).toBe(30);
    expect(store.getState().defaultRestSeconds).toBe(90);
    expect(store.getState().language).toBe('en');
    expect(store.getState().weekStart).toBe('sun');
    expect(store.getState().keepScreenAwake).toBe(false);
    expect(store.getState().restCountdownBeeps).toBe(true);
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
