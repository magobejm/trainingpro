import { getCurrentLocale } from '../../i18n/locale';

export function localCoachDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function shiftCoachDate(value: string, days: number): string {
  const date = new Date(value + 'T12:00:00');
  date.setDate(date.getDate() + days);
  return localCoachDate(date);
}
export function shiftCoachMonth(value: string, months: number): string {
  const date = new Date(value + 'T12:00:00');
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, last));
  return localCoachDate(date);
}
export function isCoachDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && localCoachDate(new Date(value + 'T12:00:00')) === value;
}
export function formatCoachDay(value: string): string {
  const day = value.slice(0, 10);
  if (!isCoachDate(day)) return day;
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, date ?? 1)
    .toLocaleDateString(getCurrentLocale(), { weekday: 'long', day: 'numeric', month: 'long' })
    .replace(/,/g, '');
}
export type CoachCalendarMode = 'week' | 'month';

export function coachWeekDays(value: string): string[] {
  const date = new Date(value + 'T12:00:00');
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => shiftCoachDate(localCoachDate(date), i));
}

export function coachMonthDays(value: string): string[] {
  const date = new Date(value + 'T12:00:00');
  date.setDate(1);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return Array.from({ length: 42 }, (_, i) => shiftCoachDate(localCoachDate(date), i));
}

export function coachCalendarRange(
  date: string,
  mode: CoachCalendarMode,
): { dateFrom: string; dateTo: string; days: string[]; listFrom: string; listTo: string } {
  if (mode === 'week') {
    const days = coachWeekDays(date);
    return { dateFrom: days[0]!, dateTo: days[days.length - 1]!, days, listFrom: days[0]!, listTo: days[days.length - 1]! };
  }
  const days = coachMonthDays(date);
  const listFrom = date.slice(0, 7) + '-01';
  const last = new Date(listFrom + 'T12:00:00');
  last.setMonth(last.getMonth() + 1);
  last.setDate(0);
  return { dateFrom: days[0]!, dateTo: days[days.length - 1]!, days, listFrom, listTo: localCoachDate(last) };
}

export function filterCoachCalendarEvents<T extends { date: string; time?: string | null }>(
  events: T[],
  input: { listFrom: string; listTo: string; selectedDay: string | null },
): T[] {
  const filtered = events.filter((event) => {
    const day = event.date.slice(0, 10);
    return input.selectedDay ? day === input.selectedDay : day >= input.listFrom && day <= input.listTo;
  });
  return [...filtered].sort(
    (a, b) => a.date.slice(0, 10).localeCompare(b.date.slice(0, 10)) || (a.time ?? '99:99').localeCompare(b.time ?? '99:99'),
  );
}

export function groupCoachCalendarEventsByDay<T extends { date: string; time?: string | null }>(
  events: T[],
): Array<{ date: string; events: T[] }> {
  const sorted = [...events].sort(
    (a, b) => a.date.slice(0, 10).localeCompare(b.date.slice(0, 10)) || (a.time ?? '99:99').localeCompare(b.time ?? '99:99'),
  );
  const groups = new Map<string, T[]>();
  for (const event of sorted) {
    const key = event.date.slice(0, 10);
    const bucket = groups.get(key);
    if (bucket) bucket.push(event);
    else groups.set(key, [event]);
  }
  return [...groups.entries()].map(([date, dayEvents]) => ({ date, events: dayEvents }));
}

export function formatCoachPeriodHeading(date: string, mode: CoachCalendarMode, locale = getCurrentLocale()): string {
  if (mode === 'month') {
    return new Date(date + 'T12:00:00').toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  }
  const days = coachWeekDays(date);
  const fmt = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  return `${fmt(days[0]!)} – ${fmt(days[6]!)}`;
}

export function coachRange(days = 90) {
  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - days);
  return { from: from.toISOString(), to: to.toISOString() };
}
