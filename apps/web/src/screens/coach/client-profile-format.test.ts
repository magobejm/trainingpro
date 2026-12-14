import { describe, expect, it } from 'vitest';
import {
  formatIsoDateInLocale,
  formatMetricDecimal,
  formatNutritionPlanSummary,
  formatWearableSource,
  humanizePlanName,
} from './client-profile-format';

const t = (key: string, options?: Record<string, number | string>): string => {
  if (key === 'coach.clientProfile.details.nutritionPlan.summary' && options) {
    return `${options.name} · ${options.kcal} kcal`;
  }
  if (key === 'coach.wearables.source.health_connect') return 'Salud de Android';
  if (key === 'coach.wearables.source.healthkit') return 'Salud de Apple';
  if (key === 'coach.wearables.source.garmin') return 'Garmin';
  return key;
};

describe('client-profile-format helpers', () => {
  it('humanizes code-like routine/plan names while leaving readable titles untouched', () => {
    expect(humanizePlanName('rutina_1')).toBe('Rutina 1');
    expect(humanizePlanName('plan_fuerza_2')).toBe('Plan fuerza 2');
    expect(humanizePlanName('hipertrofia-fase-1')).toBe('Hipertrofia fase 1');
    expect(humanizePlanName('Fuerza - Fase 2')).toBe('Fuerza - Fase 2');
  });

  it('avoids repeating target kcal when already included in the nutrition plan name', () => {
    expect(formatNutritionPlanSummary('2000 kcal', 2000, t)).toBe('2000 kcal');
    expect(formatNutritionPlanSummary('Definición 2.000 kcal', 2000, t)).toBe('Definición 2.000 kcal');
    expect(formatNutritionPlanSummary('plan_definicion', 2000, t)).toBe('Plan definicion · 2000 kcal');
    expect(formatNutritionPlanSummary('plan_base', null, t)).toBe('Plan base');
  });

  it('formats ISO dates in locale without raw YYYY-MM-DD output', () => {
    const formatted = formatIsoDateInLocale('2026-11-06', 'es');
    expect(formatted).not.toBe('2026-11-06');
    expect(formatted).toContain('6');
    expect(formatted).toContain('2026');
    expect(formatIsoDateInLocale('invalid', 'es')).toBe('invalid');
  });

  it('translates raw wearable provider codes into human names', () => {
    expect(formatWearableSource('HEALTH_CONNECT', t)).toBe('Salud de Android');
    expect(formatWearableSource('HEALTHKIT', t)).toBe('Salud de Apple');
    expect(formatWearableSource('GARMIN', t)).toBe('Garmin');
    expect(formatWearableSource('CUSTOM_BAND', t)).toBe('Custom band');
  });

  it('formats metric decimals using the active locale', () => {
    expect(formatMetricDecimal(68.5, 'es-ES')).toBe('68,5');
    expect(formatMetricDecimal('68.5', 'es-ES')).toBe('68,5');
  });
});
