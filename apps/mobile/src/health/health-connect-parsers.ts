import type { HealthActivity } from './provider';

const MAX_EXTERNAL_ID_LENGTH = 160;
const MAX_SPORT_TYPE_LENGTH = 40;
const JOULES_PER_KCAL = 4184;
const KJ_PER_KCAL = 4.184;

const EXERCISE_SPORT_MAP: Record<number, string> = {
  0: 'workout',
  3: 'strength_training',
  5: 'basketball',
  6: 'strength_training',
  8: 'cycling',
  9: 'cycling',
  11: 'boxing',
  13: 'calisthenics',
  16: 'dancing',
  17: 'strength_training',
  25: 'elliptical',
  36: 'hiit',
  37: 'hiking',
  41: 'jump_rope',
  42: 'strength_training',
  43: 'strength_training',
  44: 'martial_arts',
  48: 'pilates',
  51: 'rock_climbing',
  53: 'rowing',
  54: 'rowing',
  56: 'running',
  57: 'running',
  61: 'skiing',
  64: 'soccer',
  67: 'strength_training',
  68: 'stair_climbing',
  69: 'stair_climbing',
  70: 'strength_training',
  71: 'stretching',
  73: 'swimming',
  74: 'swimming',
  76: 'tennis',
  79: 'walking',
  81: 'strength_training',
  83: 'yoga',
};

/** Extracts the latest positive resting heart rate (bpm) from Health Connect records. */
export function latestRestingHr(records: readonly Record<string, unknown>[]): number | null {
  return latestPositiveRounded(records, 'beatsPerMinute');
}

/** Extracts the latest positive HRV RMSSD (ms) from Health Connect records. */
export function latestHrvMs(records: readonly Record<string, unknown>[]): number | null {
  return latestPositiveRounded(records, 'heartRateVariabilityMillis');
}

/** Sums positive active calories burned across Health Connect EnergyResult records. */
export function sumActiveKcal(records: readonly Record<string, unknown>[]): number | null {
  let total = 0;
  let hasPositive = false;
  for (const record of records) {
    const kcal = readEnergyKcal(record['energy']);
    if (kcal != null && kcal > 0) {
      total += kcal;
      hasPositive = true;
    }
  }
  return hasPositive ? Math.round(total) : null;
}

/** Maps Health Connect ExerciseSession records into deduplicated HealthActivity entries. */
export function mapExerciseSessions(records: readonly Record<string, unknown>[]): HealthActivity[] {
  const seen = new Set<string>();
  const activities: HealthActivity[] = [];
  for (const record of records) {
    const startMs = Date.parse(String(record['startTime'] ?? ''));
    const endMs = Date.parse(String(record['endTime'] ?? ''));
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) continue;
    const startAt = new Date(startMs).toISOString();
    const exerciseType = readExerciseType(record['exerciseType']);
    const externalId = resolveExternalId(record['metadata'], exerciseType, startAt);
    if (seen.has(externalId)) continue;
    seen.add(externalId);
    activities.push({
      durationS: Math.max(0, Math.round((endMs - startMs) / 1000)),
      externalId,
      sportType: mapSportType(exerciseType),
      startAt,
    });
  }
  return activities;
}

function latestPositiveRounded(records: readonly Record<string, unknown>[], field: string): number | null {
  let latestValue: number | null = null;
  let latestTime = Number.NEGATIVE_INFINITY;
  for (const record of records) {
    const value = readPositiveNumber(record[field]);
    if (value == null) continue;
    const timeMs = Date.parse(String(record['time'] ?? ''));
    if (Number.isFinite(timeMs)) {
      if (timeMs >= latestTime) {
        latestTime = timeMs;
        latestValue = value;
      }
    } else if (latestTime === Number.NEGATIVE_INFINITY) {
      latestValue = value;
    }
  }
  return latestValue == null ? null : Math.round(latestValue);
}

function readPositiveNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function readEnergyKcal(energy: unknown): number | null {
  if (typeof energy === 'number') return Number.isFinite(energy) ? energy : null;
  if (!energy || typeof energy !== 'object') return null;
  const obj = energy as Record<string, unknown>;
  const inKcal = finiteNumber(obj['inKilocalories']);
  if (inKcal != null) return inKcal;
  const inCal = finiteNumber(obj['inCalories']);
  if (inCal != null) return inCal / 1000;
  const inKj = finiteNumber(obj['inKilojoules']);
  if (inKj != null) return inKj / KJ_PER_KCAL;
  const inJ = finiteNumber(obj['inJoules']);
  if (inJ != null) return inJ / JOULES_PER_KCAL;
  return null;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function readExerciseType(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : null;
}

function resolveExternalId(metadata: unknown, exerciseType: number | null, startAt: string): string {
  if (metadata && typeof metadata === 'object') {
    const rawId = (metadata as Record<string, unknown>)['id'];
    if (typeof rawId === 'string' && rawId.trim().length > 0) {
      return rawId.trim().slice(0, MAX_EXTERNAL_ID_LENGTH);
    }
  }
  const typePart = exerciseType == null ? 'unknown' : String(exerciseType);
  return `hc:${typePart}:${startAt}`.slice(0, MAX_EXTERNAL_ID_LENGTH);
}

function mapSportType(exerciseType: number | null): string {
  if (exerciseType == null) return 'workout';
  const mapped = EXERCISE_SPORT_MAP[exerciseType] ?? `exercise_${exerciseType}`;
  return mapped.slice(0, MAX_SPORT_TYPE_LENGTH);
}
