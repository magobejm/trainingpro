import { formatMetricDecimal } from './client-profile-format';

/** Formats a numeric chart tick with the active locale decimal separator. */
export function formatChartAxisValue(value: unknown, locale: string): string {
  if (typeof value === 'number' && Number.isFinite(value)) return formatMetricDecimal(value, locale);
  const numeric = Number(
    String(value ?? '')
      .trim()
      .replace(',', '.'),
  );
  if (Number.isFinite(numeric) && String(value ?? '').trim() !== '') return formatMetricDecimal(numeric, locale);
  return String(value ?? '');
}
