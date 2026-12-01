import { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { ensurePermission } from '../../data/push-registration';
import { useClientPreferencesStore } from '../../store/client-preferences.store';
import { findRestSoundOption, restNotificationChannelId, type RestSoundId } from './rest-sound.types';

const REST_NOTIFICATION_ID = 'rest-timer';

type RestNotice = {
  body: string;
  channelName: string;
  title: string;
};

const CANCEL_SLACK_MS = 2_000;

export function useRestEndNotification(rest: { endAt: number } | null | undefined, texts: RestNotice): void {
  const endAt = rest === undefined ? undefined : (rest?.endAt ?? null);
  const scheduledEndAt = useRef<number | null>(null);
  const restSound = useClientPreferencesStore((state) => state.restSound);
  const restVibration = useClientPreferencesStore((state) => state.restVibration);
  const restBackgroundNotice = useClientPreferencesStore((state) => state.restBackgroundNotice);
  const { body, channelName, title } = texts;

  useEffect(() => {
    if (endAt === undefined) return;
    if (endAt == null || !restBackgroundNotice) {
      const dueAt = scheduledEndAt.current;
      scheduledEndAt.current = null;
      if (!restBackgroundNotice || dueAt == null || dueAt - Date.now() > CANCEL_SLACK_MS) {
        void cancelRestEnd();
      }
      return;
    }
    scheduledEndAt.current = endAt;
    void scheduleRestEnd(endAt, { body, channelName, title }, { sound: restSound, vibration: restVibration });
  }, [body, channelName, endAt, restBackgroundNotice, restSound, restVibration, title]);
}

export async function scheduleRestEnd(
  endAt: number,
  texts: RestNotice,
  prefs?: { sound: RestSoundId; vibration: boolean },
): Promise<void> {
  if (Platform.OS === 'web' || endAt <= Date.now()) return;
  const store = useClientPreferencesStore.getState();
  const soundId = prefs?.sound ?? store.restSound;
  const vibration = prefs?.vibration ?? store.restVibration;
  const channelId = restNotificationChannelId(soundId, vibration);
  const soundMeta = findRestSoundOption(soundId);
  await ensureRestChannel(channelId, texts.channelName, soundMeta.notificationSound, vibration);
  const granted = await ensurePermission();
  if (!granted) return;
  await Notifications.scheduleNotificationAsync({
    content: {
      body: texts.body,
      data: { kind: 'rest-timer' },
      sound: soundMeta.notificationSound,
      title: texts.title,
      vibrate: vibration ? [0, 400, 200, 400] : undefined,
    },
    identifier: REST_NOTIFICATION_ID,
    trigger: {
      channelId,
      date: new Date(endAt),
      type: Notifications.SchedulableTriggerInputTypes.DATE,
    },
  });
}

export async function cancelRestEnd(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(REST_NOTIFICATION_ID).catch(() => undefined);
}

async function ensureRestChannel(
  channelId: string,
  channelName: string,
  sound: string | 'default' | false,
  vibration: boolean,
): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(channelId, {
    enableVibrate: vibration,
    importance: Notifications.AndroidImportance.HIGH,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    name: channelName,
    sound: sound === false ? null : sound,
    vibrationPattern: vibration ? [0, 400, 200, 400] : undefined,
  });
}
