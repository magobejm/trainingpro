import { Platform, Vibration } from 'react-native';
import { useClientPreferencesStore } from '../../store/client-preferences.store';
import { playCountdownTick, playRestEndSound } from './rest-sound';

const recentFeedbackKeys: string[] = [];
const MAX_RECENT_KEYS = 20;

export function clearRestFeedbackDedupeForTests(): void {
  recentFeedbackKeys.length = 0;
}

export function triggerRestEndFeedback(eventKey?: string): boolean {
  if (eventKey) {
    if (recentFeedbackKeys.includes(eventKey)) return false;
    recentFeedbackKeys.push(eventKey);
    if (recentFeedbackKeys.length > MAX_RECENT_KEYS) {
      recentFeedbackKeys.shift();
    }
  }
  const prefs = useClientPreferencesStore.getState();
  if (prefs.restVibration) {
    triggerVibration();
  }
  void playRestEndSound({
    mixWithMusic: prefs.restMixWithMusic,
    sound: prefs.restSound,
    volume: prefs.restSoundVolume,
  });
  return true;
}

export function triggerCountdownTick(remainingSeconds: number): boolean {
  if (remainingSeconds < 1 || remainingSeconds > 3) return false;
  const prefs = useClientPreferencesStore.getState();
  if (!prefs.restCountdownBeeps || prefs.restSound === 'none') return false;
  void playCountdownTick({
    mixWithMusic: prefs.restMixWithMusic,
    volume: prefs.restSoundVolume,
  });
  return true;
}

export function pulseRestEnd(): void {
  triggerRestEndFeedback();
}

function triggerVibration(): void {
  if (Platform.OS === 'web') {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([350, 150, 350]);
      } catch {
        // Ignore browser vibration restrictions.
      }
    }
    return;
  }
  if (Platform.OS === 'ios') {
    void triggerIosHaptics();
    return;
  }
  Vibration.vibrate([0, 350, 150, 350]);
}

async function triggerIosHaptics(): Promise<void> {
  try {
    const haptics = await import('expo-haptics');
    await haptics.notificationAsync(haptics.NotificationFeedbackType.Success);
  } catch {
    Vibration.vibrate([0, 350, 150, 350]);
  }
}
