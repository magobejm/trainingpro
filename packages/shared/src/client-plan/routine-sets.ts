import { formatHeartRateBand } from '../heart-rate-band';
import { formatClock, usesMinuteDuration, toSetDisplayValue } from '../set-variable-units';
import type { ClientRoutineExercise, ClientRoutineSet } from './types';

import { resolveLockedFields, setVariablesForType, type SetVariableKey } from '../exercise-set-variables';
function formatRestLabel(seconds: number): string {
  return formatClock(seconds);
}
function filterRoutineSetColumns<T extends { key: string }>(columns: T[], lockedFields?: string[]): T[] {
  return columns.filter((column) => !lockedFields?.includes(column.key));
}

export type RoutineSetColumn = {
  format: (set: ClientRoutineSet) => string;
  key: string;
  labelKey: string;
};

function formatBand(min: null | number | undefined, max: null | number | undefined): string {
  return formatHeartRateBand(min, max) || '-';
}

function formatNumber(value: null | number | undefined): string {
  if (value == null) return '-';
  return String(value);
}

function formatWeight(value: null | number | undefined): string {
  if (value == null) return '-';
  return `${value}kg`;
}

function formatRest(value: null | number | undefined): string {
  if (value == null) return '-';
  return formatRestLabel(value);
}

function formatText(value: null | string | undefined): string {
  if (!value?.trim()) return '-';
  return value.trim();
}

export function routineSetColumnsForType(type: ClientRoutineExercise['type'], lockedFields?: string[]): RoutineSetColumn[] {
  return filterRoutineSetColumns(getRoutineSetColumnsForType(type), resolveLockedFields(type, lockedFields));
}

const ROUTINE_COLUMN_BY_KEY: Record<SetVariableKey, RoutineSetColumn> = {
  reps: { key: 'reps', labelKey: 'client.label.reps', format: (set) => formatNumber(set.reps) },
  weightKg: {
    key: 'weightKg',
    labelKey: 'mobile.client.exercise.seriesTable.weight',
    format: (set) => formatWeight(set.weightKg),
  },
  rpe: { key: 'rpe', labelKey: 'client.label.rpe', format: (set) => formatNumber(set.rpe) },
  fcMaxPct: {
    key: 'fcMaxPct',
    labelKey: 'mobile.client.exercise.seriesTable.fcMaxPct',
    format: (set) => formatBand(set.fcMaxPct, set.fcMaxPctMax),
  },
  distanceMeters: {
    key: 'distanceMeters',
    labelKey: 'mobile.client.exercise.seriesTable.distance',
    format: (set) => (set.distanceMeters == null ? '-' : `${set.distanceMeters / 1000} km`),
  },
  durationSeconds: {
    key: 'durationSeconds',
    labelKey: 'mobile.client.exercise.seriesTable.duration',
    format: (set) => formatRest(set.durationSeconds),
  },
  heartRate: {
    key: 'heartRate',
    labelKey: 'mobile.client.exercise.seriesTable.heartRate',
    format: (set) => formatBand(set.heartRate, set.heartRateMax),
  },
  rir: { key: 'rir', labelKey: 'client.label.rir', format: (set) => formatNumber(set.rir) },
  fcReservePct: {
    key: 'fcReservePct',
    labelKey: 'mobile.client.exercise.seriesTable.fcReservePct',
    format: (set) => formatBand(set.fcReservePct, set.fcReservePctMax),
  },
  rom: { key: 'rom', labelKey: 'mobile.client.exercise.seriesTable.rom', format: (set) => formatText(set.rom) },
  restSeconds: { key: 'restSeconds', labelKey: 'client.today.restTimer', format: (set) => formatRest(set.restSeconds) },
};

function getRoutineSetColumnsForType(type: ClientRoutineExercise['type']): RoutineSetColumn[] {
  return setVariablesForType(type).map((key) =>
    key === 'durationSeconds' && usesMinuteDuration(type)
      ? {
          ...ROUTINE_COLUMN_BY_KEY[key],
          labelKey: 'mobile.client.exercise.seriesTable.durationMinutes',
          format: (set) => (set.durationSeconds == null ? '-' : `${toSetDisplayValue(type, key, set.durationSeconds)} min`),
        }
      : ROUTINE_COLUMN_BY_KEY[key],
  );
}

export function exerciseTypeShowsRepRange(type: ClientRoutineExercise['type']): boolean {
  return type === 'strength' || type === 'plio' || type === 'mobility' || type === 'sport';
}

export function formatRepRangeBounds(repsMin: null | number | undefined, repsMax: null | number | undefined): null | string {
  if (repsMin != null && repsMax != null) {
    return repsMin === repsMax ? String(repsMin) : `${repsMin}-${repsMax}`;
  }
  if (repsMin != null) return String(repsMin);
  if (repsMax != null) return String(repsMax);
  return null;
}

export function formatExerciseRepRange(exercise: ClientRoutineExercise): null | string {
  if (!exerciseTypeShowsRepRange(exercise.type)) return null;
  return formatRepRangeBounds(exercise.repsMin, exercise.repsMax);
}

export function isAdvancedRoutineSet(set: ClientRoutineSet): boolean {
  return Boolean(set.advancedTechnique?.trim());
}

export type ExerciseSetSummary = { repsLabel: null | string; setCount: number; weightKg: null | number };

/** Resumen legible de un ejercicio: series, repeticiones y peso sin abrir la fila. */
export function summarizeExerciseSets(exercise: ClientRoutineExercise): ExerciseSetSummary {
  const setCount = exercise.sets.length || exercise.setsPlanned || 0;
  const firstWithReps = exercise.sets.find((set) => set.reps != null && set.reps > 0);
  const repsLabel = formatExerciseRepRange(exercise) ?? (firstWithReps ? String(firstWithReps.reps) : null);
  const weights = exercise.sets.map((set) => set.weightKg).filter((value): value is number => value != null && value > 0);
  return { repsLabel, setCount, weightKg: weights.length ? Math.max(...weights) : null };
}
