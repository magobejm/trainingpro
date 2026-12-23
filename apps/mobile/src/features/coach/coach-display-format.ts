import { formatCoachShortDate } from '../../screens/coach/coach-home-day';
import { humanizeRoutineName } from '../../screens/client/routine-name.utils';
import { coachWorkspaceLocale } from '../../i18n/coach-workspace.locale';

type Translate = (key: string, options?: Record<string, string | number>) => string;

export function formatTriageSeverity(severity: string, t: Translate): string {
  return t('coachWorkspace.severity.' + severity, { defaultValue: severity });
}

export function formatTriageReportWeek(weekStart: string): string {
  return formatCoachShortDate(weekStart, 'es-ES');
}

export function formatTriageFollowupDetail(dueDate?: string | null, note?: string | null): string {
  return [dueDate ? formatCoachShortDate(dueDate, 'es-ES') : '', note ?? ''].filter(Boolean).join(' · ');
}

export function formatCoachMeasureValue(value?: number | null): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(value);
}

export function formatCoachRoutineOption(name: string): string {
  return humanizeRoutineName(name);
}

export function formatCoachWeekLabel(weekStart: string): string {
  const formatted = formatCoachShortDate(weekStart, 'es-ES');
  return formatted.replace(/\s*2026$/, '').trim() || formatted;
}

export function coachDateFilterLabels(locale: 'es' | 'en'): { from: string; to: string } {
  const copy = coachWorkspaceLocale(locale);
  return { from: copy['coachWorkspace.from'] ?? '', to: copy['coachWorkspace.to'] ?? '' };
}

export function formatCoachPercent(value: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(Math.round(value * 10) / 10);
}
