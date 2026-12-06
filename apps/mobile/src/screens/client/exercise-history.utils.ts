import { formatClock, type ExerciseBlockType, type ExerciseHistorySet } from '@trainerpro/shared';
import {
  DISTANCE_LABEL_DECIMALS,
  distanceUnitLabel,
  formatWeightValue,
  metersToDisplayDistance,
  METRIC_UNITS,
  weightUnitLabel,
  type UnitPreferences,
} from '../../utils/units';

type ColumnKey = Exclude<keyof ExerciseHistorySet, 'itemId' | 'setIndex'>;
type Column = { key: ColumnKey; label: string; unit?: string };
const columns: Column[] = [
  { key: 'repsDone', label: 'reps' },
  { key: 'weightDoneKg', label: 'weight', unit: 'kg' },
  { key: 'effortRpe', label: 'rpe' },
  { key: 'hrMaxPctDone', label: 'fcMaxPct', unit: '%' },
  { key: 'durationSecondsDone', label: 'duration' },
  { key: 'distanceDoneMeters', label: 'distance', unit: 'km' },
  { key: 'heartRateDone', label: 'heartRate', unit: 'bpm' },
  { key: 'effortRir', label: 'rir' },
  { key: 'hrReservePctDone', label: 'fcReservePct', unit: '%' },
  { key: 'romDone', label: 'rom' },
  { key: 'restSecondsDone', label: 'rest' },
];

function columnUnit(column: Column, units: UnitPreferences): string | undefined {
  if (column.key === 'weightDoneKg') return weightUnitLabel(units.weightUnit);
  if (column.key === 'distanceDoneMeters') return distanceUnitLabel(units.distanceUnit);
  return column.unit;
}

export function historyColumns(
  sets: ExerciseHistorySet[],
  _type?: ExerciseBlockType,
  units: UnitPreferences = METRIC_UNITS,
): Column[] {
  void _type;
  return columns
    .filter(({ key }) => sets.some((set) => set[key] != null && set[key] !== ''))
    .map((column) => ({ ...column, unit: columnUnit(column, units) }));
}

export function historyCell(
  value: number | string | null | undefined,
  key?: Column['key'],
  _type?: ExerciseBlockType,
  units: UnitPreferences = METRIC_UNITS,
): string {
  void _type;
  if (typeof value === 'number' && key === 'distanceDoneMeters') {
    const converted = metersToDisplayDistance(value, units.distanceUnit, DISTANCE_LABEL_DECIMALS);
    return converted == null ? '—' : String(converted);
  }
  if (typeof value === 'number' && key === 'weightDoneKg' && units.weightUnit !== 'kg') {
    return formatWeightValue(value, units.weightUnit) ?? '—';
  }
  if (typeof value === 'number' && (key === 'durationSecondsDone' || key === 'restSecondsDone')) return formatClock(value);
  return value == null || value === '' ? '—' : String(value);
}

export function historyDate(value: string, language: string): string {
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString(language, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}
