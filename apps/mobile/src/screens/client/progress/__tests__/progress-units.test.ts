import { exerciseMetricDefs, routineMetricDefs, type ProgressDailyPoint } from '@trainerpro/shared';
import type { TFunction } from 'i18next';
import {
  adaptMetricDef,
  adaptMetricDefs,
  exerciseKpisForUnits,
  formatAuditCell,
  formatAuditColumnHeader,
  formatAuditHeaderDistance,
  formatExerciseLoad,
} from '../progress-units';

const IMPERIAL = { distanceUnit: 'mi' as const, weightUnit: 'lb' as const };
const METRIC = { distanceUnit: 'km' as const, weightUnit: 'kg' as const };

describe('progress-units', () => {
  it('returns metric definitions untouched when units are metric (zero-loss passthrough)', () => {
    const tonnage = routineMetricDefs.find((m) => m.key === 'tonnage')!;
    expect(adaptMetricDef(tonnage, METRIC)).toBe(tonnage);

    const cardioPoints = [{ avgPaceMinKm: 5, distanceMeters: 5000 } as ProgressDailyPoint];
    const sportMetrics = exerciseMetricDefs('sport', cardioPoints);
    for (const metric of sportMetrics) {
      expect(adaptMetricDef(metric, METRIC)).toBe(metric);
    }
  });

  it('adapts weight, distance, and pace metric definitions for lb and mi', () => {
    const tonnage = adaptMetricDefs(routineMetricDefs, IMPERIAL).find((m) => m.key === 'tonnage')!;
    expect(tonnage.unit).toBe('lb');
    expect(100 / (tonnage.divisor ?? 1)).toBeCloseTo(220.4623, 3);

    const sportPoints = [{ avgPaceMinKm: 5, avgRpe: 7.5, distanceMeters: 1609.344, e1rm: 100 } as ProgressDailyPoint];
    const adapted = adaptMetricDefs(exerciseMetricDefs('sport', sportPoints), IMPERIAL);

    const e1rm = adapted.find((m) => m.key === 'e1rm')!;
    expect(e1rm.unit).toBe('lb');
    expect(100 / (e1rm.divisor ?? 1)).toBeCloseTo(220.4623, 3);

    const distance = adapted.find((m) => m.key === 'distanceMeters')!;
    expect(distance.unit).toBe('mi');
    expect(1609.344 / (distance.divisor ?? 1)).toBeCloseTo(1, 5);

    const pace = adapted.find((m) => m.key === 'avgPaceMinKm')!;
    expect(pace.unit).toBe('min/mi');
    expect(5 / (pace.divisor ?? 1)).toBeCloseTo(8.04672, 4);

    // Non-unit metrics stay untouched
    const rpe = adapted.find((m) => m.key === 'avgRpe')!;
    expect(rpe.unit).toBe('');
    expect(rpe.divisor).toBeUndefined();
  });

  it('formats exercise card load and KPIs in kg and lb', () => {
    expect(formatExerciseLoad(false, 100, 'N/A', 'lb')).toBe('N/A');
    expect(formatExerciseLoad(true, null, 'N/A', 'lb')).toBe('—');
    expect(formatExerciseLoad(true, 100, 'N/A', 'kg')).toBe('100 kg');
    expect(formatExerciseLoad(true, 100, 'N/A', 'lb')).toContain('220');
    expect(formatExerciseLoad(true, 100, 'N/A', 'lb').endsWith(' lb')).toBe(true);

    const kpisKg = exerciseKpisForUnits({ maxWeightKg: 100, recordE1rm: 120, sessionCount: 4 }, 'strength', 'N/A', 'kg');
    expect(kpisKg.find((k) => k.key === 'maxWeightKg')?.value).toBe('100 kg');
    expect(kpisKg.find((k) => k.key === 'recordE1rm')?.value).toBe('120 kg');

    const kpisLb = exerciseKpisForUnits({ maxWeightKg: 100, recordE1rm: 120, sessionCount: 4 }, 'strength', 'N/A', 'lb');
    expect(kpisLb.find((k) => k.key === 'maxWeightKg')?.value.endsWith(' lb')).toBe(true);
    expect(kpisLb.find((k) => k.key === 'recordE1rm')?.value.endsWith(' lb')).toBe(true);
    expect(kpisLb.find((k) => k.key === 'validSessions')?.value).toBe('4');

    const cardioKpisLb = exerciseKpisForUnits(
      { maxWeightKg: null, recordE1rm: null, sessionCount: 2 },
      'cardio',
      'N/A',
      'lb',
    );
    expect(cardioKpisLb.find((k) => k.key === 'maxWeightKg')?.value).toBe('N/A');
    expect(cardioKpisLb.find((k) => k.key === 'recordE1rm')?.value).toBe('N/A');
  });

  it('formats audit headers, distance header, and cells in metric and imperial', () => {
    const t = ((key: string, opts?: Record<string, string>) =>
      opts?.unit ? `${key}:${opts.unit}` : key) as unknown as TFunction;

    expect(formatAuditHeaderDistance(5000, 'km')).toBe('5 km');
    expect(formatAuditHeaderDistance(1609.344, 'mi')).toBe('1 mi');

    expect(formatAuditColumnHeader('weightKg', 'weight', METRIC, t)).toBe('progressDashboard.weight');
    expect(formatAuditColumnHeader('weightKg', 'weight', IMPERIAL, t)).toBe('mobile.client.progress.auditWeight:lb');
    expect(formatAuditColumnHeader('distanceMeters', 'distance', METRIC, t)).toBe('progressDashboard.distance');
    expect(formatAuditColumnHeader('distanceMeters', 'distance', IMPERIAL, t)).toBe(
      'mobile.client.progress.auditDistanceMi',
    );

    expect(formatAuditCell('weightKg', 100, METRIC)).toBe('100');
    expect(formatAuditCell('weightKg', 100, IMPERIAL)).toContain('220');
    expect(formatAuditCell('distanceMeters', 1609.344, METRIC)).toContain('1');
    expect(formatAuditCell('distanceMeters', 1609.344, IMPERIAL)).toBe('1');
    expect(formatAuditCell('rom', 'Full', IMPERIAL)).toBe('Full');
  });
});
