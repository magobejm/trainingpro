/* eslint-disable @typescript-eslint/no-require-imports */
import { Platform } from 'react-native';
import type { AudioPlayer } from 'expo-audio';
import { useClientPreferencesStore } from '../../store/client-preferences.store';
import type { RestSoundId, SoundPlayOptions } from './rest-sound.types';
import { playWebCountdownTick, playWebSound, unlockWebAudio } from './web-audio-synth';

type NativeSoundKey = Exclude<RestSoundId, 'none'> | 'tick';

let activePlayer: AudioPlayer | null = null;
let releaseTimer: ReturnType<typeof setTimeout> | null = null;

export function unlockRestAudio(): void {
  if (Platform.OS === 'web') {
    unlockWebAudio();
  }
}

export async function playRestEndSound(options?: SoundPlayOptions): Promise<void> {
  const prefs = useClientPreferencesStore.getState();
  const sound = options?.sound ?? prefs.restSound;
  const volume = options?.volume ?? prefs.restSoundVolume;
  const mixWithMusic = options?.mixWithMusic ?? prefs.restMixWithMusic;
  if (sound === 'none' || volume <= 0 || isJestEnv()) return;
  if (Platform.OS === 'web') {
    await playWebSound(sound, volume);
    return;
  }
  await playNativeAsset(sound, volume, mixWithMusic, 1600);
}

export async function previewRestSound(sound: RestSoundId, volume: number, mixWithMusic = true): Promise<void> {
  await playRestEndSound({ mixWithMusic, sound, volume });
}

export async function playCountdownTick(options?: Omit<SoundPlayOptions, 'sound'>): Promise<void> {
  const prefs = useClientPreferencesStore.getState();
  const volume = options?.volume ?? prefs.restSoundVolume;
  const mixWithMusic = options?.mixWithMusic ?? prefs.restMixWithMusic;
  if (prefs.restSound === 'none' || volume <= 0 || isJestEnv()) return;
  if (Platform.OS === 'web') {
    await playWebCountdownTick(volume);
    return;
  }
  await playNativeAsset('tick', Math.min(1, volume * 0.75), mixWithMusic, 400);
}

async function playNativeAsset(
  key: NativeSoundKey,
  volume: number,
  mixWithMusic: boolean,
  releaseAfterMs: number,
): Promise<void> {
  try {
    const expoAudio = await import('expo-audio');
    const mode = mixWithMusic ? 'duckOthers' : 'doNotMix';
    await expoAudio.setAudioModeAsync({
      interruptionMode: mode,
      interruptionModeAndroid: mode,
      playsInSilentMode: true,
    });
    disposeActivePlayer();
    const player = expoAudio.createAudioPlayer(resolveNativeAsset(key));
    player.volume = Math.max(0, Math.min(1, volume));
    activePlayer = player;
    player.play();
    releaseTimer = setTimeout(() => {
      if (activePlayer === player) {
        disposeActivePlayer();
      }
    }, releaseAfterMs);
  } catch {
    // Audio playback failure must never block timer completion.
  }
}

function disposeActivePlayer(): void {
  if (releaseTimer) {
    clearTimeout(releaseTimer);
    releaseTimer = null;
  }
  if (activePlayer) {
    try {
      activePlayer.remove();
    } catch {
      // Ignore player cleanup error.
    }
    activePlayer = null;
  }
}

function resolveNativeAsset(key: NativeSoundKey): number {
  switch (key) {
    case 'bell':
      return require('../../../assets/sounds/rest_bell.wav') as number;
    case 'beep':
      return require('../../../assets/sounds/rest_beep.wav') as number;
    case 'gong':
      return require('../../../assets/sounds/rest_gong.wav') as number;
    case 'tick':
      return require('../../../assets/sounds/rest_tick.wav') as number;
    case 'chime':
    case 'system':
      return require('../../../assets/sounds/rest_chime.wav') as number;
  }
}

function isJestEnv(): boolean {
  return (
    typeof process !== 'undefined' &&
    Boolean((process.env as Record<string, string | undefined> | undefined)?.['JEST_WORKER_ID'])
  );
}
