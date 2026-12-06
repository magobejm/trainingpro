import { routineSetColumnsForType, type ClientRoutineExercise, type RoutineSetColumn } from '@trainerpro/shared';
import { formatDistanceMeters, formatWeight, METRIC_UNITS, type UnitPreferences } from '../../utils/units';

export * from '@trainerpro/shared';

/**
 * Mobile-only wrapper around shared `routineSetColumnsForType` that applies the
 * client's preferred display units without altering shared/web/coach behavior.
 * Metric units return the exact shared columns unchanged (zero-loss passthrough).
 */
export function routineSetColumnsForUnits(
  type: ClientRoutineExercise['type'],
  lockedFields?: string[],
  units: UnitPreferences = METRIC_UNITS,
): RoutineSetColumn[] {
  const base = routineSetColumnsForType(type, lockedFields);
  if (units.weightUnit === 'kg' && units.distanceUnit === 'km') return base;
  return base.map((column) => {
    if (column.key === 'weightKg' && units.weightUnit === 'lb') {
      return {
        ...column,
        format: (set) => (set.weightKg == null ? '-' : formatWeight(set.weightKg, 'lb', { fallback: '-' })),
      };
    }
    if (column.key === 'distanceMeters' && units.distanceUnit === 'mi') {
      return {
        ...column,
        labelKey: 'mobile.client.exercise.seriesTable.distanceMi',
        format: (set) =>
          set.distanceMeters == null ? '-' : formatDistanceMeters(set.distanceMeters, 'mi', { fallback: '-' }),
      };
    }
    return column;
  });
}
