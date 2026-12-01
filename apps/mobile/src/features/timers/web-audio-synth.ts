import type { RestSoundId } from './rest-sound.types';

type BrowserAudioContext = AudioContext;

let sharedContext: BrowserAudioContext | null = null;

function getAudioContext(): BrowserAudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedContext || sharedContext.state === 'closed') {
    sharedContext = new Ctor();
  }
  return sharedContext;
}

export function unlockWebAudio(): void {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
  } catch {
    // Ignore browser audio unlock failures.
  }
}

export async function playWebSound(soundId: RestSoundId, volume: number): Promise<void> {
  if (soundId === 'none' || volume <= 0) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => undefined);
    }
    const now = ctx.currentTime + 0.01;
    const gain = Math.max(0.01, Math.min(1, volume));
    if (soundId === 'bell') {
      tone(ctx, now, 880, 0.75, gain * 0.55, 'sine');
      tone(ctx, now, 1760, 0.55, gain * 0.25, 'sine');
      return;
    }
    if (soundId === 'beep') {
      tone(ctx, now, 1000, 0.12, gain * 0.55, 'square');
      tone(ctx, now + 0.2, 1000, 0.12, gain * 0.55, 'square');
      return;
    }
    if (soundId === 'gong') {
      tone(ctx, now, 330, 0.95, gain * 0.6, 'triangle');
      tone(ctx, now, 495, 0.75, gain * 0.28, 'sine');
      return;
    }
    if (soundId === 'system') {
      tone(ctx, now, 659.25, 0.16, gain * 0.45, 'sine');
      tone(ctx, now + 0.12, 987.77, 0.28, gain * 0.5, 'sine');
      return;
    }
    tone(ctx, now, 1046.5, 0.26, gain * 0.45, 'sine');
    tone(ctx, now + 0.15, 1568, 0.45, gain * 0.5, 'sine');
  } catch {
    // Ignore browser audio playback failures.
  }
}

export async function playWebCountdownTick(volume: number): Promise<void> {
  if (volume <= 0) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => undefined);
    }
    tone(ctx, ctx.currentTime + 0.01, 880, 0.06, Math.max(0.01, Math.min(1, volume * 0.4)), 'sine');
  } catch {
    // Ignore browser audio playback failures.
  }
}

function tone(
  ctx: BrowserAudioContext,
  startAt: number,
  freq: number,
  duration: number,
  peak: number,
  type: OscillatorType,
): void {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startAt);
  amp.gain.setValueAtTime(0.0001, startAt);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), startAt + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.02);
}
