import type { ClientProgressPhoto, ProgressPose } from '../../data/hooks/useClientMeQuery';
import { getActiveUnits } from '../../store/client-preferences.store';
import { displayWeightToKg, LB_PER_KG, roundTo, type WeightUnit } from '../../utils/units';

export type { ProgressPose };
export const PROGRESS_POSES: ProgressPose[] = ['front', 'side', 'back'];

export type MeasurementKey = 'heightCm' | 'hipCm' | 'waistCm' | 'weightKg';

export type MeasurementEntry = {
  heightCm: number | null;
  hipCm: number | null;
  waistCm: number | null;
  weightKg: number | null;
};

const RANGES: Record<MeasurementKey, [number, number]> = {
  heightCm: [80, 260],
  hipCm: [40, 220],
  waistCm: [40, 220],
  weightKg: [20, 400],
};

export function groupPhotosByPose(photos: ClientProgressPhoto[]): Record<ProgressPose | 'other', ClientProgressPhoto[]> {
  const groups: Record<ProgressPose | 'other', ClientProgressPhoto[]> = { back: [], front: [], other: [], side: [] };
  for (const photo of photos) {
    const pose = photo.pose;
    if (pose === 'front' || pose === 'side' || pose === 'back') groups[pose].push(photo);
    else groups.other.push(photo);
  }
  return groups;
}

export function parseDecimalInput(raw: string): number | undefined {
  const trimmed = raw.trim().replace(',', '.');
  if (!trimmed) return undefined;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : undefined;
}

type MeasurementForm = { body: Partial<Record<MeasurementKey, number>> } | { error: 'empty' | 'invalid' };

export function weightBoundsForUnit(unit: WeightUnit): [number, number] {
  const [minKg, maxKg] = RANGES.weightKg;
  if (unit === 'kg') return [minKg, maxKg];
  return [roundTo(minKg * LB_PER_KG, 1), roundTo(maxKg * LB_PER_KG, 1)];
}

export function readMeasurementForm(
  values: Record<MeasurementKey, string>,
  weightUnit: WeightUnit = getActiveUnits().weightUnit,
): MeasurementForm {
  const body: Partial<Record<MeasurementKey, number>> = {};
  for (const key of Object.keys(RANGES) as MeasurementKey[]) {
    const raw = values[key].trim();
    if (!raw) continue;
    const value = parseDecimalInput(raw);
    const [min, max] = RANGES[key];
    if (value === undefined) return { error: 'invalid' };
    const metric = key === 'weightKg' ? displayWeightToKg(value, weightUnit) : value;
    if (metric === null || metric < min || metric > max) return { error: 'invalid' };
    body[key] = metric;
  }
  return Object.keys(body).length > 0 ? { body } : { error: 'empty' };
}

export function previousMeasure(entries: MeasurementEntry[], index: number, key: MeasurementKey): number | null {
  for (let cursor = index + 1; cursor < entries.length; cursor += 1) {
    const value = entries[cursor]?.[key];
    if (typeof value === 'number') return value;
  }
  return null;
}

export function formatDelta(current: number | null, previous: number | null): string | null {
  if (current === null || previous === null) return null;
  const delta = Math.round((current - previous) * 10) / 10;
  if (delta === 0) return '0';
  const text = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(delta);
  return delta > 0 ? `+${text}` : text;
}

export function computeBmi(heightCm: null | number, weightKg: null | number): null | number {
  if (!heightCm || !weightKg) return null;
  const heightM = heightCm / 100;
  if (heightM <= 0) return null;
  return Math.round((Number(weightKg) / (heightM * heightM)) * 10) / 10;
}

const PLACEHOLDER_PHOTO_PATTERNS = [
  /\/sample-\d+\.(png|jpe?g|webp)$/i,
  /\/assets\/(avatars|placeholders)\//i,
  /\/uploads\/demo\//i,
];

function stripUrlQuery(value: string): string {
  return value.split(/[?#]/, 1)[0] ?? value;
}

export function isPlaceholderProgressPhoto(photo: Pick<ClientProgressPhoto, 'imagePath' | 'imageUrl'>): boolean {
  const candidates = [photo.imagePath, photo.imageUrl].filter((value): value is string => Boolean(value?.trim()));
  return candidates.some((raw) => {
    const clean = stripUrlQuery(raw.trim());
    return PLACEHOLDER_PHOTO_PATTERNS.some((pattern) => pattern.test(clean));
  });
}

export function filterActivePhotos(photos: ClientProgressPhoto[]): ClientProgressPhoto[] {
  return photos.filter((p) => !p.archived && !isPlaceholderProgressPhoto(p));
}

export function formatMetric(value: null | number | string, unit: string): string {
  if (value === null || value === undefined || value === '') return '–';
  const numeric = typeof value === 'number' ? value : Number(String(value).trim().replace(',', '.'));
  const text = Number.isFinite(numeric)
    ? new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(numeric)
    : String(value);
  return unit ? `${text} ${unit}` : text;
}

export function hasAnyMeasure(client: {
  fcMax: null | number;
  fcRest: null | number;
  heightCm: null | number;
  hipCm: null | number;
  sex: null | string;
  waistCm: null | number;
  weightKg: null | number;
}): boolean {
  return (
    client.heightCm !== null ||
    client.weightKg !== null ||
    client.waistCm !== null ||
    client.hipCm !== null ||
    client.sex !== null ||
    client.fcMax !== null ||
    client.fcRest !== null
  );
}
