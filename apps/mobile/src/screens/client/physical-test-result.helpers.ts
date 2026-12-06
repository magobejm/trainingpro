import type { PhysicalTestFieldKey } from '@trainerpro/shared';
import type { RecordPhysicalTestInput } from '../../data/hooks/usePhysicalTests';
import { displayWeightToKg, kgToDisplayWeight, type WeightUnit } from '../../utils/units';

export function initialPhysicalTestValues(
  client: { birthDate?: string | null; weightKg?: number | null } | undefined,
  weightUnit: WeightUnit = 'kg',
  now: Date = new Date(),
): Record<string, string> {
  const values: Record<string, string> = {};
  if (client?.weightKg) {
    const display = kgToDisplayWeight(client.weightKg, weightUnit);
    if (display != null) values.weight = String(display);
  }
  if (client?.birthDate) {
    const birth = new Date(client.birthDate);
    let years = now.getFullYear() - birth.getFullYear();
    if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) {
      years -= 1;
    }
    if (years > 0) values.age = String(years);
  }
  return values;
}

export function buildPhysicalTestInput(
  fields: PhysicalTestFieldKey[],
  values: Record<string, string>,
  extra: { age: number; eyesClosed: boolean; gender: 'F' | 'M'; level: 'Avanzado' | 'Recreacional' },
  weightUnit: WeightUnit = 'kg',
): RecordPhysicalTestInput {
  const input: RecordPhysicalTestInput = { age: extra.age, gender: extra.gender };
  const numeric: Array<'distance' | 'hr' | 'palier' | 'reps' | 'timeMin' | 'timeSec' | 'weight' | 'workload'> = [
    'distance',
    'hr',
    'palier',
    'reps',
    'timeMin',
    'timeSec',
    'weight',
    'workload',
  ];
  for (const key of numeric) {
    if (!fields.includes(key) || !values[key]) continue;
    const parsed = Number(values[key].replace(',', '.'));
    if (!Number.isFinite(parsed)) continue;
    input[key] = key === 'weight' ? (displayWeightToKg(parsed, weightUnit) ?? parsed) : parsed;
  }
  if (fields.includes('eyesClosed')) input.eyesClosed = extra.eyesClosed;
  if (fields.includes('level')) input.level = extra.level;
  return input;
}
