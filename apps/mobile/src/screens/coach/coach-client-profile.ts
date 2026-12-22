import { humanizeRoutineName } from '../client/routine-name.utils';
import { formatCoachChatWhen, formatCoachShortDate } from './coach-home-day';

export type ProfileCalendarEvent = {
  clientId: string | null;
  date: string;
  planDayTitle?: string | null;
  sessionId?: string | null;
  title: string | null;
  type: string;
};

export type ProfileRecordedSession = {
  sessionDate: string;
  sessionId: string;
};

export type ProfileSessionPick =
  | { date: string; kind: 'last' | 'today'; sessionId: string | null; title: string }
  | { kind: 'none' };

/** Hora del chat pendiente, con el mismo formato de 24 horas que Inicio. */
export function profileChatWhen(iso: string, locale?: string): string {
  return locale ? formatCoachChatWhen(iso, locale) : formatCoachChatWhen(iso);
}

/** Nombre de la rutina activa, o nada si el cliente no tiene plan. */
export function profileRoutineLabel(name?: string | null): string | null {
  const trimmed = name?.trim() ?? '';
  return trimmed ? humanizeRoutineName(trimmed) : null;
}

/** Filas de la lista inferior. La rutina activa vive arriba, junto al chat y la sesión. */
export function profileMenuFeatures(): readonly [
  'progress',
  'sessions',
  'wellness',
  'tests',
  'measures',
  'photos',
  'routineHistory',
  'timeline',
  'nutrition',
  'notes',
  'incidents',
] {
  return [
    'progress',
    'sessions',
    'wellness',
    'tests',
    'measures',
    'photos',
    'routineHistory',
    'timeline',
    'nutrition',
    'notes',
    'incidents',
  ];
}

/** Sesión de hoy en la agenda del cliente; si no hay, la última registrada. */
export function pickProfileSession(input: {
  clientId: string;
  lastSessions: ProfileRecordedSession[];
  today: string;
  todayEvents: ProfileCalendarEvent[];
}): ProfileSessionPick {
  const todayWorkout = input.todayEvents.find(
    (event) => event.type === 'workout' && event.clientId === input.clientId && event.date.slice(0, 10) === input.today,
  );
  if (todayWorkout) {
    const title = (todayWorkout.planDayTitle ?? todayWorkout.title ?? '').trim();
    return {
      date: input.today,
      kind: 'today',
      sessionId: todayWorkout.sessionId ?? null,
      title,
    };
  }
  const last = input.lastSessions[0];
  if (!last) return { kind: 'none' };
  return {
    date: last.sessionDate.slice(0, 10),
    kind: 'last',
    sessionId: last.sessionId,
    title: '',
  };
}

/** Subtítulo de la fila de sesión, con la fecha en el mismo formato que el resto de la ficha. */
export function profileSessionSubtitle(
  session: ProfileSessionPick,
  c: (key: 'noSession') => string,
  locale?: string,
): string {
  if (session.kind === 'none') return c('noSession');
  const when = locale ? formatCoachShortDate(session.date, locale) : formatCoachShortDate(session.date);
  return session.title ? `${session.title} · ${when}` : when;
}
