import type { Triage } from '../../features/coach/coach-triage-model';
import { getCurrentLocale } from '../../i18n/locale';

type Copy = (key: string, values?: Record<string, number | string>) => string;

export type CoachHomeQueueRow = { clientId: string; detail: string; id: string; name: string };

/** Hora de un chat sin leer, en el idioma de la app y en reloj de 24 horas. */
export function formatCoachChatWhen(iso: string, locale = getCurrentLocale()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(locale, {
    day: 'numeric',
    hour: '2-digit',
    hour12: false,
    minute: '2-digit',
    month: 'short',
  });
}

/** Día de calendario en español, por ejemplo «18 dic 2026». */
export function formatCoachShortDate(value: string, locale = getCurrentLocale()): string {
  const day = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return value;
  const [year, month, date] = day.split('-').map(Number);
  const parsed = new Date(year ?? 1970, (month ?? 1) - 1, date ?? 1);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '');
}

/** Fechas de la sesión abierta: día de la sesión y, si existe, fecha original. */
export function formatCoachSessionDates(
  sessionDate: string,
  originDate?: string | null,
  locale?: string,
): { origin: string | null; session: string } {
  return {
    origin: originDate ? (locale ? formatCoachShortDate(originDate, locale) : formatCoachShortDate(originDate)) : null,
    session: locale ? formatCoachShortDate(sessionDate, locale) : formatCoachShortDate(sessionDate),
  };
}

/** Gravedad y motivo de una incidencia abierta, en una sola línea. */
export function incidentQueueDetail(severity: string, description?: string | null): string {
  const reason = description?.trim() ?? '';
  if (!reason) return severity;
  const short = reason.length > 80 ? reason.slice(0, 78) + '…' : reason;
  return `${severity} · ${short}`;
}

/** Pendientes de Inicio: chat, incidencias, seguimientos, llamadas, motivación y planes. */
export function coachHomePendingCount(triage: Triage | undefined): number {
  if (!triage) return 0;
  return (
    triage.chat.length +
    triage.incidents.length +
    (triage.followups?.length ?? 0) +
    triage.calls.length +
    triage.mood.length +
    triage.adherence.length +
    triage.reports.length +
    triage.wearableSignals.length +
    triage.routines.length +
    triage.nutrition.length
  );
}

/** Lo que se ve al abrir Inicio, y lo que queda detrás de un acceso. */
export function coachHomeDaySections(): {
  behind: readonly ['motivation', 'plan'];
  primary: readonly ['sessions', 'chat', 'incidents', 'followups'];
} {
  return {
    behind: ['motivation', 'plan'],
    primary: ['sessions', 'chat', 'incidents', 'followups'],
  };
}

export function namedCoachHomeQueues(triage: Triage | undefined, c: Copy) {
  const row = (clientId: string, detail: string, id: string, name: string): CoachHomeQueueRow => ({
    clientId,
    detail,
    id,
    name,
  });
  return {
    followups: [
      ...(triage?.followups ?? []).map((item) =>
        row(item.clientId, [item.dueDate, item.note].filter(Boolean).join(' · '), item.id, item.name),
      ),
      ...(triage?.calls ?? []).map((item) => row(item.clientId, item.time, item.id, item.name)),
    ],
    motivation: [
      ...(triage?.mood ?? []).map((item) => row(item.clientId, moodLine(item, c), 'mood-' + item.clientId, item.name)),
      ...(triage?.adherence ?? []).map((item) =>
        row(item.clientId, adherenceLine(item, c), 'adherence-' + item.clientId, item.name),
      ),
      ...(triage?.reports ?? []).map((item) => row(item.clientId, formatCoachShortDate(item.weekStart), item.id, item.name)),
      ...(triage?.wearableSignals ?? []).map((item) =>
        row(item.clientId, wearableLine(item), 'wearable-' + item.clientId, item.name),
      ),
    ],
    plan: [
      ...(triage?.routines ?? []).map((item) =>
        row(item.clientId, routineDetail(item, c), 'routine-' + item.clientId, item.name),
      ),
      ...(triage?.nutrition ?? []).map((item) =>
        row(item.clientId, c('noNutrition'), 'nutrition-' + item.clientId, item.name),
      ),
    ],
  };
}

function routineDetail(row: Triage['routines'][number], c: Copy): string {
  if (row.kind === 'noRoutine') return c('noRoutine');
  if (row.kind === 'noCalendar') return c('noCalendar');
  if (row.kind === 'ending') return c('daysLeft', { count: row.daysLeft ?? 0 });
  return row.kind;
}

function moodLine(row: Triage['mood'][number], c: Copy): string {
  return row.motivation == null ? c('queueMotivation') : c('reasonMood', { mood: row.motivation });
}

function adherenceLine(row: Triage['adherence'][number], c: Copy): string {
  const ratio = row.weekAdherence;
  const percent = ratio == null ? null : Math.round(ratio <= 1 ? ratio * 100 : ratio);
  const parts = [
    percent == null ? '' : c('reasonAdherence', { percent }),
    row.daysWithoutWorkout == null ? '' : c('reasonInactive', { days: row.daysWithoutWorkout }),
  ].filter(Boolean);
  return parts.join(' · ');
}

function wearableLine(row: { hrvMs: number | null; sleepMinutes: number | null }): string {
  const parts = [
    row.sleepMinutes != null ? (row.sleepMinutes / 60).toFixed(1) + ' h' : '',
    row.hrvMs != null ? Math.round(row.hrvMs) + ' ms' : '',
  ].filter(Boolean);
  return parts.join(' · ');
}
