export type RestSoundId = 'bell' | 'beep' | 'chime' | 'gong' | 'system' | 'none';

export type SoundPlayOptions = {
  mixWithMusic?: boolean;
  sound?: RestSoundId;
  volume?: number;
};

export type RestShiftOption = 10 | 15 | 30;

export type DefaultRestOption = 0 | 60 | 90 | 120 | 180;

export type AppLanguage = 'es' | 'en';

export type WeekStartDay = 'mon' | 'sun';

export type RestSoundOption = {
  id: RestSoundId;
  labelKey: string;
  notificationSound: string | 'default' | false;
};

export const REST_SOUND_OPTIONS: readonly RestSoundOption[] = [
  { id: 'bell', labelKey: 'mobile.client.tools.sounds.bell', notificationSound: 'rest_bell.wav' },
  { id: 'beep', labelKey: 'mobile.client.tools.sounds.beep', notificationSound: 'rest_beep.wav' },
  { id: 'chime', labelKey: 'mobile.client.tools.sounds.chime', notificationSound: 'rest_chime.wav' },
  { id: 'gong', labelKey: 'mobile.client.tools.sounds.gong', notificationSound: 'rest_gong.wav' },
  { id: 'system', labelKey: 'mobile.client.tools.sounds.system', notificationSound: 'default' },
  { id: 'none', labelKey: 'mobile.client.tools.sounds.none', notificationSound: false },
];

export const REST_SHIFT_OPTIONS: readonly RestShiftOption[] = [10, 15, 30];

export const DEFAULT_REST_OPTIONS: readonly DefaultRestOption[] = [0, 60, 90, 120, 180];

export function findRestSoundOption(id: RestSoundId): RestSoundOption {
  return REST_SOUND_OPTIONS.find((item) => item.id === id) ?? REST_SOUND_OPTIONS[0]!;
}

export function restNotificationChannelId(sound: RestSoundId, vibration: boolean): string {
  return `rest-timer-${sound}-${vibration ? 'v' : 'nv'}`;
}
