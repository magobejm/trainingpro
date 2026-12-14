import type { SessionOutcome } from '@trainerpro/shared';
import type { CoachCalendarEvent } from '../../features/coach/CoachCalendarScreen';
import { getCurrentLocale } from '../../i18n/locale';
import { humanizeRoutineName } from '../client/routine-name.utils';

export type CoachClientSummary = {
  firstName: string;
  id: string;
  lastName: string;
};

export type TodaySessionItem = {
  clientId: string | null;
  clientName: string;
  event: CoachCalendarEvent;
  id: string;
  outcome: SessionOutcome;
  sessionId: string | null;
  time: string | null;
  title: string;
};

export type CoachNextAction =
  | { count: number; kind: 'incidents' }
  | { clientName: string; kind: 'session'; sessionId: string }
  | { kind: 'create-client' }
  | { kind: 'calendar' };

/** Formats the coach's today header date in words including month (e.g. "viernes 11 de diciembre"). */
export function formatCoachLongDate(date: Date, locale = getCurrentLocale()): string {
  return date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/,/g, '');
}

/** Splits today's calendar items into workout sessions (with client name and status) and other events. */
export function buildTodaySessions(
  events: CoachCalendarEvent[],
  clients: CoachClientSummary[],
): { otherEvents: CoachCalendarEvent[]; sessions: TodaySessionItem[] } {
  const namesById = new Map(clients.map((c) => [c.id, `${c.firstName} ${c.lastName}`.trim()]));
  const sessions: TodaySessionItem[] = [];
  const otherEvents: CoachCalendarEvent[] = [];

  for (const event of events) {
    if (event.type !== 'workout') {
      otherEvents.push(event);
      continue;
    }
    const clientName = event.clientName?.trim() || (event.clientId ? namesById.get(event.clientId) : '') || '';
    const rawTitle = event.planDayTitle ?? event.title ?? '';
    const title = rawTitle.trim() ? humanizeRoutineName(rawTitle) : '';
    sessions.push({
      clientId: event.clientId,
      clientName,
      event,
      id: event.id,
      outcome: event.outcome ?? 'pending',
      sessionId: event.sessionId ?? null,
      time: event.time ?? null,
      title,
    });
  }

  sessions.sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99') || a.clientName.localeCompare(b.clientName));
  return { otherEvents, sessions };
}

/** Picks a single high-priority CTA instead of repeating bottom-nav tabs. */
export function resolveCoachNextAction(input: {
  clientsCount: number;
  openIncidents: number;
  sessions: TodaySessionItem[];
}): CoachNextAction {
  if (input.openIncidents > 0) {
    return { count: input.openIncidents, kind: 'incidents' };
  }
  const activeSession =
    input.sessions.find((s) => s.sessionId && (s.outcome === 'in_progress' || s.outcome === 'incomplete')) ??
    input.sessions.find((s) => s.sessionId);
  if (activeSession?.sessionId) {
    return { clientName: activeSession.clientName, kind: 'session', sessionId: activeSession.sessionId };
  }
  if (input.clientsCount === 0) {
    return { kind: 'create-client' };
  }
  return { kind: 'calendar' };
}
