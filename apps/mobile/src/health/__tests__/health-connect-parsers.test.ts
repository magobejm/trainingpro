import { latestHrvMs, latestRestingHr, mapExerciseSessions, sumActiveKcal } from '../health-connect-parsers';

describe('latestRestingHr', () => {
  it('returns null when there are no positive records', () => {
    expect(latestRestingHr([])).toBeNull();
    expect(latestRestingHr([{ beatsPerMinute: 0 }, { beatsPerMinute: -10 }, { beatsPerMinute: '60' }])).toBeNull();
  });

  it('extracts and rounds the latest positive resting heart rate', () => {
    expect(
      latestRestingHr([
        { time: '2026-12-03T06:00:00Z', beatsPerMinute: 62.4 },
        { time: '2026-12-03T08:00:00Z', beatsPerMinute: 57.6 },
        { time: '2026-12-03T07:00:00Z', beatsPerMinute: 60.1 },
      ]),
    ).toBe(58);
  });

  it('falls back to the last positive record when timestamps are absent', () => {
    expect(latestRestingHr([{ beatsPerMinute: 61.2 }, { beatsPerMinute: 58.7 }])).toBe(59);
  });
});

describe('latestHrvMs', () => {
  it('returns null when there are no positive records', () => {
    expect(latestHrvMs([])).toBeNull();
    expect(latestHrvMs([{ heartRateVariabilityMillis: 0 }, { heartRateVariabilityMillis: Number.NaN }])).toBeNull();
  });

  it('extracts and rounds the latest positive HRV RMSSD value', () => {
    expect(
      latestHrvMs([
        { time: '2026-12-03T05:00:00Z', heartRateVariabilityMillis: 41.2 },
        { time: '2026-12-03T07:30:00Z', heartRateVariabilityMillis: 48.6 },
      ]),
    ).toBe(49);
  });
});

describe('sumActiveKcal', () => {
  it('returns null when no positive energy records exist', () => {
    expect(sumActiveKcal([])).toBeNull();
    expect(sumActiveKcal([{ energy: { inKilocalories: 0 } }, { energy: { inKilocalories: -5 } }])).toBeNull();
  });

  it('supports inKilocalories, inCalories, inKilojoules, inJoules, and numbers', () => {
    expect(
      sumActiveKcal([
        { energy: { inKilocalories: 120.4, inCalories: 120400, inKilojoules: 503.75, inJoules: 503750 } },
        { energy: { inCalories: 50000 } },
        { energy: { inKilojoules: 418.4 } },
        { energy: { inJoules: 41840 } },
        { energy: 20.3 },
      ]),
    ).toBe(Math.round(120.4 + 50 + 100 + 10 + 20.3));
  });
});

describe('mapExerciseSessions', () => {
  it('maps valid sessions using metadata.id and readable sportType', () => {
    const result = mapExerciseSessions([
      {
        endTime: '2026-12-03T08:45:00.000Z',
        exerciseType: 56,
        metadata: { id: '  hc-uuid-1  ' },
        startTime: '2026-12-03T08:00:00.000Z',
      },
      {
        endTime: '2026-12-03T10:30:00+01:00',
        exerciseType: 70,
        metadata: { id: 'hc-uuid-2' },
        startTime: '2026-12-03T09:30:00+01:00',
      },
    ]);

    expect(result).toEqual([
      {
        durationS: 2700,
        externalId: 'hc-uuid-1',
        sportType: 'running',
        startAt: '2026-12-03T08:00:00.000Z',
      },
      {
        durationS: 3600,
        externalId: 'hc-uuid-2',
        sportType: 'strength_training',
        startAt: '2026-12-03T08:30:00.000Z',
      },
    ]);
  });

  it('builds deterministic externalId when metadata.id is missing and deduplicates', () => {
    const longId = 'a'.repeat(200);
    const result = mapExerciseSessions([
      {
        endTime: '2026-12-03T09:00:00Z',
        exerciseType: 8,
        metadata: { id: '   ' },
        startTime: '2026-12-03T08:00:00Z',
      },
      {
        endTime: '2026-12-03T09:10:00Z',
        exerciseType: 8,
        startTime: '2026-12-03T08:00:00Z',
      },
      {
        endTime: '2026-12-03T11:00:00Z',
        exerciseType: 999,
        metadata: { id: longId },
        startTime: '2026-12-03T10:00:00Z',
      },
      {
        endTime: '2026-12-03T11:00:00Z',
        exerciseType: 36,
        metadata: { id: longId },
        startTime: '2026-12-03T10:00:00Z',
      },
    ]);

    expect(result).toEqual([
      {
        durationS: 3600,
        externalId: 'hc:8:2026-12-03T08:00:00.000Z',
        sportType: 'cycling',
        startAt: '2026-12-03T08:00:00.000Z',
      },
      {
        durationS: 3600,
        externalId: 'a'.repeat(160),
        sportType: 'exercise_999',
        startAt: '2026-12-03T10:00:00.000Z',
      },
    ]);
  });

  it('skips invalid timestamps or negative durations and maps fallback workout', () => {
    const result = mapExerciseSessions([
      { startTime: 'invalid', endTime: '2026-12-03T09:00:00Z', exerciseType: 56 },
      { startTime: '2026-12-03T10:00:00Z', endTime: '2026-12-03T09:00:00Z', exerciseType: 56 },
      { startTime: '2026-12-03T10:00:00Z', endTime: '2026-12-03T10:00:00Z' },
    ]);

    expect(result).toEqual([
      {
        durationS: 0,
        externalId: 'hc:unknown:2026-12-03T10:00:00.000Z',
        sportType: 'workout',
        startAt: '2026-12-03T10:00:00.000Z',
      },
    ]);
  });
});
