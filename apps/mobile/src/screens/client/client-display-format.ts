import { getCurrentLocale } from '../../i18n/locale';
import { humanizeRoutineName } from './routine-name.utils';

type HistoryItem = {
  createdAt: string;
  measuredAt?: string | null;
  weightKg?: number | null;
};

export function clientDecimalSeparator(locale = getCurrentLocale()): '.' | ',' {
  return locale.toLowerCase().startsWith('en') ? '.' : ',';
}

export function formatClientDecimal(value: number, locale = getCurrentLocale()): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);
}

export function formatClientMeasureHistory(
  item: HistoryItem,
  label: string,
  unit: string,
  locale = 'es-ES',
): { values: string; when: string } {
  const when = formatClientProgressDate(item.measuredAt || item.createdAt, locale);
  const weight = item.weightKg == null ? '' : `${label} ${formatClientDecimal(item.weightKg, locale)} ${unit}`;
  return { values: weight, when };
}

export function formatClientProgressTitle(name: string): string {
  return humanizeRoutineName(name);
}

export function formatClientProgressDate(value: string, locale = getCurrentLocale()): string {
  const day = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return value;
  const [year, month, date] = day.split('-').map(Number);
  const parsed = new Date(year ?? 1970, (month ?? 1) - 1, date ?? 1);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '');
}

export function formatClientProgressRange(from: string, to?: string | null, locale = 'es-ES'): string {
  return `${formatClientProgressDate(from, locale)} — ${to ? formatClientProgressDate(to, locale) : ''}`;
}
