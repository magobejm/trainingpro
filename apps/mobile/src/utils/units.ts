/**
 * Client-side unit conversion (presentation + input boundary only).
 *
 * The API, the database and every coach view stay 100% metric (kg, m/km, cm).
 * These helpers convert metric values to the client's preferred display unit and
 * convert user input back to metric before anything is sent to the API.
 *
 * Metric units (`kg`, `km`) are a strict passthrough: values are returned untouched,
 * so selecting metric never introduces rounding drift.
 */

export type WeightUnit = 'kg' | 'lb';
export type DistanceUnit = 'km' | 'mi';

export type UnitPreferences = {
  distanceUnit: DistanceUnit;
  weightUnit: WeightUnit;
};

export const WEIGHT_UNITS: readonly WeightUnit[] = ['kg', 'lb'];
export const DISTANCE_UNITS: readonly DistanceUnit[] = ['km', 'mi'];
export const METRIC_UNITS: UnitPreferences = { distanceUnit: 'km', weightUnit: 'kg' };

export const LB_PER_KG = 2.2046226218;
export const MI_PER_KM = 0.6213711922;
export const M_PER_MI = 1609.344;
export const M_PER_KM = 1000;

/** lb values keep 2 decimals: 0.01 lb < 0.005 kg, so kg (2 decimals, DB precision) round-trips losslessly. */
export const LB_INPUT_DECIMALS = 2;
/** kg converted from lb input is stored with the DB precision (Decimal(6, 2)). */
export const KG_STORAGE_DECIMALS = 2;
/** mi values keep 4 decimals: 0.0001 mi ≈ 0.16 m, so integer metres round-trip losslessly. */
export const MI_INPUT_DECIMALS = 4;
/** Default decimals for read-only labels. */
export const WEIGHT_LABEL_DECIMALS = 1;
export const DISTANCE_LABEL_DECIMALS = 2;

type Maybe = null | number | undefined;

export type UnitFormatOptions = {
  /** Max decimals for the formatted value. Metric values default to 2, imperial to the label defaults. */
  decimals?: number;
  /** Text returned for null/undefined/NaN values. */
  fallback?: string;
  /** Decimal separator used for the formatted number. */
  separator?: '.' | ',';
};

export function isWeightUnit(value: unknown): value is WeightUnit {
  return value === 'kg' || value === 'lb';
}

export function isDistanceUnit(value: unknown): value is DistanceUnit {
  return value === 'km' || value === 'mi';
}

export function isMetricUnits(units: UnitPreferences): boolean {
  return units.weightUnit === 'kg' && units.distanceUnit === 'km';
}

function isFiniteNumber(value: Maybe): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** Math.max(0, Math.floor(decimals));
  const rounded = Math.round(Math.abs(value) * factor) / factor;
  const signed = value < 0 ? -rounded : rounded;
  return Object.is(signed, -0) ? 0 : signed;
}

/** Formats a number with at most `decimals` decimals, trimming trailing zeros. */
export function formatUnitNumber(value: number, decimals: number, separator: '.' | ',' = '.'): string {
  const text = String(roundTo(value, decimals));
  return separator === ',' ? text.replace('.', ',') : text;
}

// ---------------------------------------------------------------------------
// Weight
// ---------------------------------------------------------------------------

export function weightUnitLabel(unit: WeightUnit): string {
  return unit === 'lb' ? 'lb' : 'kg';
}

/** kg → display unit. `kg` is a strict passthrough; `lb` is rounded to `decimals` (lossless by default). */
export function kgToDisplayWeight(kg: Maybe, unit: WeightUnit, decimals = LB_INPUT_DECIMALS): null | number {
  if (!isFiniteNumber(kg)) return null;
  if (unit === 'kg') return kg;
  return roundTo(kg * LB_PER_KG, decimals);
}

/** Display unit → kg (API). `kg` is a strict passthrough; `lb` is stored with DB precision. */
export function displayWeightToKg(value: Maybe, unit: WeightUnit): null | number {
  if (!isFiniteNumber(value)) return null;
  if (unit === 'kg') return value;
  return roundTo(value / LB_PER_KG, KG_STORAGE_DECIMALS);
}

/** Formats a metric weight for display: `60 kg` / `132.3 lb`. */
export function formatWeight(kg: Maybe, unit: WeightUnit, options: UnitFormatOptions = {}): string {
  const value = formatWeightValue(kg, unit, options);
  return value === null ? (options.fallback ?? '—') : `${value} ${weightUnitLabel(unit)}`;
}

/** Same as `formatWeight` but without the unit suffix (for i18n templates with their own unit). */
export function formatWeightValue(kg: Maybe, unit: WeightUnit, options: UnitFormatOptions = {}): null | string {
  if (!isFiniteNumber(kg)) return null;
  const decimals = options.decimals ?? (unit === 'kg' ? KG_STORAGE_DECIMALS : WEIGHT_LABEL_DECIMALS);
  const display = unit === 'kg' ? kg : kg * LB_PER_KG;
  return formatUnitNumber(display, decimals, options.separator);
}

// ---------------------------------------------------------------------------
// Distance
// ---------------------------------------------------------------------------

export function distanceUnitLabel(unit: DistanceUnit): string {
  return unit === 'mi' ? 'mi' : 'km';
}

/** metres → display unit (km / mi). `km` keeps the historical exact `m / 1000`. */
export function metersToDisplayDistance(meters: Maybe, unit: DistanceUnit, decimals = MI_INPUT_DECIMALS): null | number {
  if (!isFiniteNumber(meters)) return null;
  if (unit === 'km') return meters / M_PER_KM;
  return roundTo(meters / M_PER_MI, decimals);
}

/** Display unit (km / mi) → integer metres (API), matching the shared `fromSetDisplayValue` rounding. */
export function displayDistanceToMeters(value: Maybe, unit: DistanceUnit): null | number {
  if (!isFiniteNumber(value)) return null;
  const meters = Math.round(value * (unit === 'mi' ? M_PER_MI : M_PER_KM));
  return Object.is(meters, -0) ? 0 : meters;
}

/** km → display unit. `km` is a strict passthrough. */
export function kmToDisplayDistance(km: Maybe, unit: DistanceUnit, decimals = MI_INPUT_DECIMALS): null | number {
  if (!isFiniteNumber(km)) return null;
  if (unit === 'km') return km;
  return roundTo(km * MI_PER_KM, decimals);
}

/** Display unit → km. `km` is a strict passthrough. */
export function displayDistanceToKm(value: Maybe, unit: DistanceUnit): null | number {
  if (!isFiniteNumber(value)) return null;
  if (unit === 'km') return value;
  return roundTo((value * M_PER_MI) / M_PER_KM, 6);
}

/** Formats metres for display: `5 km` / `3.11 mi`. */
export function formatDistanceMeters(meters: Maybe, unit: DistanceUnit, options: UnitFormatOptions = {}): string {
  if (!isFiniteNumber(meters)) return options.fallback ?? '—';
  return formatDistanceKm(meters / M_PER_KM, unit, options);
}

/** Formats km for display: `5 km` / `3.11 mi`. */
export function formatDistanceKm(km: Maybe, unit: DistanceUnit, options: UnitFormatOptions = {}): string {
  if (!isFiniteNumber(km)) return options.fallback ?? '—';
  const decimals = options.decimals ?? (unit === 'km' ? 3 : DISTANCE_LABEL_DECIMALS);
  const display = unit === 'km' ? km : km * MI_PER_KM;
  return `${formatUnitNumber(display, decimals, options.separator)} ${distanceUnitLabel(unit)}`;
}

// ---------------------------------------------------------------------------
// Pace / speed
// ---------------------------------------------------------------------------

export function paceUnitLabel(unit: DistanceUnit): string {
  return unit === 'mi' ? 'min/mi' : 'min/km';
}

export function speedUnitLabel(unit: DistanceUnit): string {
  return unit === 'mi' ? 'mph' : 'km/h';
}

/** Pace in seconds per km → seconds per display unit. `km` is a strict passthrough. */
export function paceSecondsPerKmToDisplay(secondsPerKm: Maybe, unit: DistanceUnit): null | number {
  if (!isFiniteNumber(secondsPerKm)) return null;
  if (unit === 'km') return secondsPerKm;
  return (secondsPerKm * M_PER_MI) / M_PER_KM;
}

/** Speed in km/h → display unit (km/h / mph). `km` is a strict passthrough. */
export function speedKmhToDisplay(kmh: Maybe, unit: DistanceUnit): null | number {
  if (!isFiniteNumber(kmh)) return null;
  if (unit === 'km') return kmh;
  return kmh * MI_PER_KM;
}

/** Formats a pace (seconds per km) as `m:ss min/km` or `m:ss min/mi`. */
export function formatPace(secondsPerKm: Maybe, unit: DistanceUnit, fallback = '—'): string {
  const seconds = paceSecondsPerKmToDisplay(secondsPerKm, unit);
  if (seconds === null || seconds <= 0) return fallback;
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const rest = String(total % 60).padStart(2, '0');
  return `${minutes}:${rest} ${paceUnitLabel(unit)}`;
}

/** Formats a speed in km/h as `12.5 km/h` or `7.8 mph`. */
export function formatSpeed(kmh: Maybe, unit: DistanceUnit, options: UnitFormatOptions = {}): string {
  const value = speedKmhToDisplay(kmh, unit);
  if (value === null) return options.fallback ?? '—';
  return `${formatUnitNumber(value, options.decimals ?? 1, options.separator)} ${speedUnitLabel(unit)}`;
}
