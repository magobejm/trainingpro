import { Vibration } from 'react-native';
import type { SessionItem } from '../../../data/hooks/useTodaySession';
import { getRestSeconds } from '../../../screens/client/active-exercise.helpers';
import { useClientPreferencesStore } from '../../../store/client-preferences.store';
import { clearRestFeedbackDedupeForTests, triggerCountdownTick, triggerRestEndFeedback } from '../rest-feedback';
import { playCountdownTick, playRestEndSound } from '../rest-sound';
import { findRestSoundOption, REST_SOUND_OPTIONS, restNotificationChannelId } from '../rest-sound.types';

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  Vibration: { vibrate: jest.fn() },
}));

jest.mock('../rest-sound', () => ({
  playCountdownTick: jest.fn(async () => undefined),
  playRestEndSound: jest.fn(async () => undefined),
}));

describe('rest-sound catalog and feedback', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearRestFeedbackDedupeForTests();
    useClientPreferencesStore.setState({
      restCountdownBeeps: false,
      restMixWithMusic: true,
      restSound: 'bell',
      restSoundVolume: 0.85,
      restVibration: true,
    });
  });

  it('defines notification sound mappings and unique channel IDs', () => {
    expect(REST_SOUND_OPTIONS.map((o) => o.id)).toEqual(['bell', 'beep', 'chime', 'gong', 'system', 'none']);
    expect(findRestSoundOption('bell').notificationSound).toBe('rest_bell.wav');
    expect(findRestSoundOption('system').notificationSound).toBe('default');
    expect(findRestSoundOption('none').notificationSound).toBe(false);
    expect(restNotificationChannelId('bell', true)).toBe('rest-timer-bell-v');
    expect(restNotificationChannelId('bell', false)).toBe('rest-timer-bell-nv');
  });

  it('deduplicates rest end feedback by eventKey and respects vibration toggle', () => {
    expect(triggerRestEndFeedback('rest:1000')).toBe(true);
    expect(triggerRestEndFeedback('rest:1000')).toBe(false);
    expect(Vibration.vibrate).toHaveBeenCalledTimes(1);
    expect(playRestEndSound).toHaveBeenCalledTimes(1);

    useClientPreferencesStore.setState({ restVibration: false });
    expect(triggerRestEndFeedback('rest:2000')).toBe(true);
    expect(Vibration.vibrate).toHaveBeenCalledTimes(1);
    expect(playRestEndSound).toHaveBeenCalledTimes(2);
  });

  it('gates 3-2-1 countdown ticks by range, toggle, and sound selection', () => {
    expect(triggerCountdownTick(3)).toBe(false);
    useClientPreferencesStore.setState({ restCountdownBeeps: true });
    expect(triggerCountdownTick(4)).toBe(false);
    expect(triggerCountdownTick(0)).toBe(false);
    expect(triggerCountdownTick(3)).toBe(true);
    expect(triggerCountdownTick(2)).toBe(true);
    expect(triggerCountdownTick(1)).toBe(true);
    expect(playCountdownTick).toHaveBeenCalledTimes(3);

    useClientPreferencesStore.setState({ restSound: 'none' });
    expect(triggerCountdownTick(2)).toBe(false);
  });

  it('falls back to client defaultRestSeconds only when unlocked and unprescribed', () => {
    const blankItem = {
      type: 'strength',
      lockedFields: [],
      plannedSets: [{ restSeconds: null, setIndex: 0 }],
      restSeconds: null,
    } as unknown as SessionItem;
    const lockedItem = {
      type: 'strength',
      lockedFields: ['restSeconds'],
      plannedSets: [{ restSeconds: null, setIndex: 0 }],
      restSeconds: null,
    } as unknown as SessionItem;
    const prescribedItem = {
      type: 'strength',
      lockedFields: [],
      plannedSets: [{ restSeconds: 45, setIndex: 0 }],
      restSeconds: null,
    } as unknown as SessionItem;

    expect(getRestSeconds(blankItem, 1, 90)).toBe(90);
    expect(getRestSeconds(lockedItem, 1, 90)).toBe(0);
    expect(getRestSeconds(prescribedItem, 1, 90)).toBe(45);
  });
});
