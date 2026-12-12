export type TranslateFn = (key: string, options?: Record<string, number | string>) => string;

const SLUG_WITH_HYPHEN_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)+$/i;

const WEARABLE_SOURCE_KEYS: Record<string, string> = {
  GARMIN: 'coach.wearables.source.garmin',
  HEALTHKIT: 'coach.wearables.source.healthkit',
  HEALTH_CONNECT: 'coach.wearables.source.health_connect',
  POLAR: 'coach.wearables.source.polar',
  STRAVA: 'coach.wearables.source.strava',
};

/** Converts internal code names like `rutina_1` or `rutina-1` into readable titles (`Rutina 1`). */
export function humanizePlanName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return name;
  const looksLikeCode = trimmed.includes('_') || (!/\s/.test(trimmed) && SLUG_WITH_HYPHEN_REGEX.test(trimmed));
  if (!looksLikeCode) return trimmed;
  const spaced = trimmed.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!spaced) return trimmed;
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Formats a nutrition plan name and target kcal without repeating kcal when already inside the name. */
export function formatNutritionPlanSummary(name: string, targetCalories: number | null | undefined, t: TranslateFn): string {
  const cleanName = humanizePlanName(name);
  if (targetCalories == null || !Number.isFinite(targetCalories)) return cleanName;
  const kcal = Math.round(targetCalories);
  const compactName = cleanName.toLowerCase().replace(/[.,\s]+/g, '');
  if (compactName.includes(`${kcal}kcal`)) return cleanName;
  return t('coach.clientProfile.details.nutritionPlan.summary', { kcal, name: cleanName });
}

/** Formats an ISO `YYYY-MM-DD` date string in the active locale (e.g. `2026-11-06` -> `6 nov 2026`). */
export function formatIsoDateInLocale(isoDate: string, locale: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return isoDate;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return isoDate;
  }
  return new Intl.DateTimeFormat(locale || 'es', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
    year: 'numeric',
  }).format(date);
}

/** Maps a raw wearable provider code like `HEALTH_CONNECT` to a human label. */
export function formatWearableSource(source: string, t: TranslateFn): string {
  const normalized = source.trim().toUpperCase();
  const key = WEARABLE_SOURCE_KEYS[normalized];
  if (key) return t(key);
  return humanizePlanName(source.trim().toLowerCase());
}

/** Formats a metric number or numeric string using locale decimal separators. */
export function formatMetricDecimal(value: number | string, locale: string): string {
  const numeric = typeof value === 'number' ? value : Number(String(value).trim().replace(',', '.'));
  if (!Number.isFinite(numeric)) return String(value);
  return new Intl.NumberFormat(locale || 'es', { maximumFractionDigits: 1 }).format(numeric);
}
