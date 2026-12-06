import type { ClientRoutineExercise } from '../../../data/hooks/useClientRoutineQuery';
import { formatExerciseRepRange, routineSetColumnsForType, routineSetColumnsForUnits } from '../routine-exercise-set.utils';

function exercise(
  type: ClientRoutineExercise['type'],
  reps: { repsMax?: null | number; repsMin?: null | number } = {},
): ClientRoutineExercise {
  return {
    coachInstructions: null,
    displayName: 'Ejercicio',
    groupId: null,
    groupType: null,
    id: 'ex-1',
    lockedFields: [],
    mediaUrl: null,
    notes: null,
    repsMax: reps.repsMax ?? null,
    repsMin: reps.repsMin ?? null,
    restSeconds: null,
    sets: [],
    setsPlanned: 3,
    sortOrder: 0,
    targetRir: null,
    targetRpe: null,
    type,
    youtubeUrl: null,
  };
}

describe('routineSetColumnsForType', () => {
  it('orders routine table columns by the shared priority', () => {
    expect(routineSetColumnsForType('strength').map((column) => column.key)).toEqual([
      'reps',
      'weightKg',
      'rpe',
      'rir',
      'restSeconds',
    ]);
    expect(routineSetColumnsForType('cardio').map((column) => column.key)).toEqual([
      'rpe',
      'fcMaxPct',
      'distanceMeters',
      'heartRate',
      'fcReservePct',
      'restSeconds',
    ]);
    expect(routineSetColumnsForType('isometric').map((column) => column.key)).toEqual([
      'weightKg',
      'rpe',
      'durationSeconds',
      'restSeconds',
    ]);
    expect(routineSetColumnsForType('plio').map((column) => column.key)).toEqual([
      'reps',
      'weightKg',
      'rpe',
      'durationSeconds',
      'restSeconds',
    ]);
    expect(routineSetColumnsForType('mobility').map((column) => column.key)).toEqual([
      'reps',
      'weightKg',
      'rpe',
      'rom',
      'restSeconds',
    ]);
  });

  it('shows six default sport columns when extra variables stay locked', () => {
    expect(routineSetColumnsForType('sport', []).map((column) => column.key)).toEqual([
      'reps',
      'weightKg',
      'rpe',
      'fcMaxPct',
      'distanceMeters',
      'restSeconds',
    ]);
  });
});

describe('formatExerciseRepRange', () => {
  it.each(['strength', 'plio', 'mobility', 'sport'] as const)('keeps the rep range for %s', (type) => {
    expect(formatExerciseRepRange(exercise(type, { repsMin: 6, repsMax: 12 }))).toBe('6-12');
  });

  it.each(['cardio', 'isometric'] as const)('hides the rep range for %s even when min/max exist', (type) => {
    expect(formatExerciseRepRange(exercise(type, { repsMin: 6, repsMax: 12 }))).toBeNull();
  });

  it('formats a single bound for strength-like types', () => {
    expect(formatExerciseRepRange(exercise('plio', { repsMin: 8 }))).toBe('8');
    expect(formatExerciseRepRange(exercise('mobility', { repsMax: 10 }))).toBe('10');
  });
});

describe('routineSetColumnsForUnits', () => {
  const baseSet = { advancedTechnique: null, note: null, setIndex: 0 };

  it('passes metric columns through untouched', () => {
    const strength = routineSetColumnsForUnits('strength', [], { distanceUnit: 'km', weightUnit: 'kg' });
    const weightCol = strength.find((c) => c.key === 'weightKg');
    expect(weightCol?.format({ ...baseSet, weightKg: 82.5 })).toBe('82.5kg');

    const cardio = routineSetColumnsForUnits('cardio', [], { distanceUnit: 'km', weightUnit: 'kg' });
    const distCol = cardio.find((c) => c.key === 'distanceMeters');
    expect(distCol?.labelKey).toBe('mobile.client.exercise.seriesTable.distance');
    expect(distCol?.format({ ...baseSet, distanceMeters: 5000 })).toBe('5 km');
  });

  it('converts weight to lb and distance to mi when imperial units are active', () => {
    const imperial = { distanceUnit: 'mi' as const, weightUnit: 'lb' as const };
    const strength = routineSetColumnsForUnits('strength', [], imperial);
    const weightCol = strength.find((c) => c.key === 'weightKg');
    expect(weightCol?.format({ ...baseSet, weightKg: 100 })).toBe('220.5 lb');
    expect(weightCol?.format({ ...baseSet, weightKg: null })).toBe('-');

    const cardio = routineSetColumnsForUnits('cardio', [], imperial);
    const distCol = cardio.find((c) => c.key === 'distanceMeters');
    expect(distCol?.labelKey).toBe('mobile.client.exercise.seriesTable.distanceMi');
    expect(distCol?.format({ ...baseSet, distanceMeters: 5000 })).toBe('3.11 mi');
    expect(distCol?.format({ ...baseSet, distanceMeters: null })).toBe('-');
  });
});
