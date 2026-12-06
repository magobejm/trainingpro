import {
  exerciseKpis,
  formatMetric,
  type DashboardMetricDef,
  type ProgressAuditSet,
  type ProgressExerciseDaily,
  type ProgressExerciseType,
} from '@trainerpro/shared';
import type { TFunction } from 'i18next';
import {
  DISTANCE_LABEL_DECIMALS,
  kgToDisplayWeight,
  LB_PER_KG,
  M_PER_KM,
  M_PER_MI,
  metersToDisplayDistance,
  METRIC_UNITS,
  paceUnitLabel,
  WEIGHT_LABEL_DECIMALS,
  weightUnitLabel,
  type DistanceUnit,
  type UnitPreferences,
  type WeightUnit,
} from '../../../utils/units';

const WEIGHTED_TYPES: readonly ProgressExerciseType[] = ['strength', 'plio', 'isometric', 'sport'];

/**
 * Adapts a shared metric definition (`kg`, `km`, `min/km`) to the client's active units.
 * Metric units return the original definition untouched (zero-loss passthrough).
 */
export function adaptMetricDef(metric: DashboardMetricDef, units: UnitPreferences = METRIC_UNITS): DashboardMetricDef {
  if (metric.unit === 'kg' && units.weightUnit === 'lb') {
    return { ...metric, divisor: (metric.divisor ?? 1) / LB_PER_KG, unit: weightUnitLabel('lb') };
  }
  if (metric.key === 'distanceMeters' && units.distanceUnit === 'mi') {
    return { ...metric, divisor: M_PER_MI, unit: 'mi' };
  }
  if (metric.key === 'avgPaceMinKm' && units.distanceUnit === 'mi') {
    return { ...metric, divisor: M_PER_KM / M_PER_MI, unit: paceUnitLabel('mi') };
  }
  return metric;
}

export function adaptMetricDefs(
  metrics: readonly DashboardMetricDef[],
  units: UnitPreferences = METRIC_UNITS,
): DashboardMetricDef[] {
  return metrics.map((metric) => adaptMetricDef(metric, units));
}

export function formatExerciseLoad(
  applies: boolean,
  value: number | null,
  notApplicable: string,
  weightUnit: WeightUnit = 'kg',
): string {
  if (!applies) return notApplicable;
  if (value === null) return '—';
  const display = kgToDisplayWeight(value, weightUnit, WEIGHT_LABEL_DECIMALS);
  return display === null ? '—' : `${formatMetric(display)} ${weightUnitLabel(weightUnit)}`;
}

export function exerciseKpisForUnits(
  kpis: ProgressExerciseDaily['kpis'] | undefined,
  type: ProgressExerciseType,
  notApplicable: string,
  weightUnit: WeightUnit = 'kg',
) {
  if (weightUnit === 'kg') return exerciseKpis(kpis, type, notApplicable);
  const unit = weightUnitLabel(weightUnit);
  const e1rm = kgToDisplayWeight(kpis?.recordE1rm, weightUnit, WEIGHT_LABEL_DECIMALS);
  const maxWeight = kgToDisplayWeight(kpis?.maxWeightKg, weightUnit, WEIGHT_LABEL_DECIMALS);
  return [
    { key: 'validSessions', value: formatMetric(kpis?.sessionCount) },
    {
      key: 'recordE1rm',
      value: type === 'strength' || kpis?.recordE1rm != null ? formatMetric(e1rm, unit) : notApplicable,
    },
    {
      key: 'maxWeightKg',
      value: WEIGHTED_TYPES.includes(type) ? formatMetric(maxWeight, unit) : notApplicable,
    },
  ];
}

export function formatAuditHeaderDistance(distanceMeters: number, distanceUnit: DistanceUnit = 'km'): string {
  if (distanceUnit === 'km') return formatMetric(distanceMeters / M_PER_KM, 'km');
  return formatMetric(metersToDisplayDistance(distanceMeters, 'mi', DISTANCE_LABEL_DECIMALS), 'mi');
}

export function formatAuditColumnHeader(
  key: keyof ProgressAuditSet,
  label: string,
  units: UnitPreferences,
  t: TFunction,
): string {
  if (key === 'weightKg' && units.weightUnit !== 'kg') {
    return t('mobile.client.progress.auditWeight', { unit: weightUnitLabel(units.weightUnit) });
  }
  if (key === 'distanceMeters' && units.distanceUnit === 'mi') {
    return t('mobile.client.progress.auditDistanceMi');
  }
  return t(`progressDashboard.${label}`);
}

export function formatAuditCell(
  key: keyof ProgressAuditSet,
  raw: ProgressAuditSet[keyof ProgressAuditSet],
  units: UnitPreferences = METRIC_UNITS,
): string {
  if (typeof raw === 'string') return raw;
  if (key === 'weightKg' && typeof raw === 'number' && units.weightUnit !== 'kg') {
    return formatMetric(kgToDisplayWeight(raw, units.weightUnit, WEIGHT_LABEL_DECIMALS));
  }
  if (key === 'distanceMeters' && typeof raw === 'number' && units.distanceUnit === 'mi') {
    return formatMetric(metersToDisplayDistance(raw, 'mi', DISTANCE_LABEL_DECIMALS));
  }
  return formatMetric(raw);
}
