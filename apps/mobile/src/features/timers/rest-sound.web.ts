import { useClientPreferencesStore } from '../../store/client-preferences.store';
import type { RestSoundId, SoundPlayOptions } from './rest-sound.types';
import { playWebCountdownTick, playWebSound, unlockWebAudio } from './web-audio-synth';

export function unlockRestAudio(): void {
  unlockWebAudio();
}

export async function playRestEndSound(options?: SoundPlayOptions): Promise<void> {
  const prefs = useClientPreferencesStore.getState();
  const sound = options?.sound ?? prefs.restSound;
  const volume = options?.volume ?? prefs.restSoundVolume;
  if (sound === 'none' || volume <= 0 || isJestEnv()) return;
  await playWebSound(sound, volume);
}

export async function previewRestSound(sound: RestSoundId, volume: number, mixWithMusic = true): Promise<void> {
  await playRestEndSound({ mixWithMusic, sound, volume });
}

export async function playCountdownTick(options?: Omit<SoundPlayOptions, 'sound'>): Promise<void> {
  const prefs = useClientPreferencesStore.getState();
  const volume = options?.volume ?? prefs.restSoundVolume;
  if (prefs.restSound === 'none' || volume <= 0 || isJestEnv()) return;
  await playWebCountdownTick(volume);
}

function isJestEnv(): boolean {
  return (
    typeof process !== 'undefined' &&
    Boolean((process.env as Record<string, string | undefined> | undefined)?.['JEST_WORKER_ID'])
  );
}
