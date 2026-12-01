import {
  clampCountdownSeconds,
  computeElapsedMs,
  computeRemainingMs,
  createStopwatchLap,
  formatPresetLabel,
  formatStopwatchMs,
  MAX_FREE_TIMER_SECONDS,
  MIN_FREE_TIMER_SECONDS,
} from '../free-timer.logic';

describe('free-timer.logic', () => {
  it('clamps countdown durations and formats preset labels', () => {
    expect(clampCountdownSeconds(1)).toBe(MIN_FREE_TIMER_SECONDS);
    expect(clampCountdownSeconds(9999)).toBe(MAX_FREE_TIMER_SECONDS);
    expect(clampCountdownSeconds(90)).toBe(90);
    expect(formatPresetLabel(45)).toBe('45 s');
    expect(formatPresetLabel(90)).toBe('1:30');
    expect(formatPresetLabel(180)).toBe('3 min');
  });

  it('computes countdown remaining ms and stopwatch elapsed ms across pause/resume', () => {
    expect(computeRemainingMs(null, 42_000, 1000)).toBe(42_000);
    expect(computeRemainingMs(50_000, 0, 45_500)).toBe(4_500);
    expect(computeRemainingMs(50_000, 0, 55_000)).toBe(0);

    expect(computeElapsedMs(null, 12_300, 99_000)).toBe(12_300);
    expect(computeElapsedMs(10_000, 5_000, 13_400)).toBe(8_400);
  });

  it('records stopwatch laps with split and cumulative deltas and formats output', () => {
    const lap1 = createStopwatchLap([], 12_500);
    expect(lap1).toEqual([{ cumulativeMs: 12_500, index: 1, splitMs: 12_500 }]);

    const lap2 = createStopwatchLap(lap1, 30_200);
    expect(lap2[0]).toEqual({ cumulativeMs: 30_200, index: 2, splitMs: 17_700 });

    expect(formatStopwatchMs(65_400)).toBe('01:05.4');
    expect(formatStopwatchMs(3_661_200)).toBe('1:01:01.2');
  });
});
