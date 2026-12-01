export const FREE_TIMER_PRESETS = [30, 45, 60, 90, 120, 180, 300] as const;
export const FREE_TIMER_SHIFT_SECONDS = 15;
export const MAX_FREE_TIMER_SECONDS = 3600;
export const MIN_FREE_TIMER_SECONDS = 5;

export type FreeTimerMode = 'countdown' | 'stopwatch';

export type StopwatchLap = {
  cumulativeMs: number;
  index: number;
  splitMs: number;
};

export function clampCountdownSeconds(seconds: number): number {
  if (!Number.isFinite(seconds)) return 60;
  return Math.max(MIN_FREE_TIMER_SECONDS, Math.min(MAX_FREE_TIMER_SECONDS, Math.round(seconds)));
}

export function computeRemainingMs(endAt: number | null, pausedMs: number, now = Date.now()): number {
  if (endAt == null) return Math.max(0, pausedMs);
  return Math.max(0, endAt - now);
}

export function computeElapsedMs(startedAt: number | null, accumulatedMs: number, now = Date.now()): number {
  if (startedAt == null) return Math.max(0, accumulatedMs);
  return Math.max(0, accumulatedMs + (now - startedAt));
}

export function createStopwatchLap(previousLaps: readonly StopwatchLap[], elapsedMs: number): StopwatchLap[] {
  const prevTotal = previousLaps[0]?.cumulativeMs ?? 0;
  const safeElapsed = Math.max(prevTotal, elapsedMs);
  const next: StopwatchLap = {
    cumulativeMs: safeElapsed,
    index: previousLaps.length + 1,
    splitMs: safeElapsed - prevTotal,
  };
  return [next, ...previousLaps];
}

export function formatStopwatchMs(totalMs: number): string {
  const safe = Math.max(0, Math.floor(totalMs));
  const tenths = Math.floor((safe % 1000) / 100);
  const totalSeconds = Math.floor(safe / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${String(hours)}:${pad2(minutes)}:${pad2(seconds)}.${String(tenths)}`;
  }
  return `${pad2(minutes)}:${pad2(seconds)}.${String(tenths)}`;
}

export function formatPresetLabel(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem === 0 ? `${mins} min` : `${mins}:${pad2(rem)}`;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}
