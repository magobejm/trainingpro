import { getCurrentLocale } from '../../i18n/locale';
import {
  finishedSessionId,
  type RoutineWeekSchedule,
  type ScheduledWorkout,
} from '../../screens/client/routine-schedule.utils';

export type TodayPrimaryTarget =
  | { kind: 'session'; sessionId: string }
  | { kind: 'day'; workout: ScheduledWorkout }
  | { kind: 'calendar' };

/** Formats the client home date including weekday, day, and month name (e.g. "viernes 11 de diciembre"). */
export function formatClientHomeDate(date: Date, locale = getCurrentLocale()): string {
  return date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/,/g, '');
}

/** Today's card opens a finished session. Anything still open, started or discarded, opens the day. */
export function resolveTodayPrimaryTarget(schedule: RoutineWeekSchedule | null): TodayPrimaryTarget {
  if (schedule?.mode !== 'calendar' || schedule.todayWorkouts.length === 0) {
    return { kind: 'calendar' };
  }
  const first = schedule.todayWorkouts[0]!;
  const sessionId = finishedSessionId(first);
  if (sessionId) return { kind: 'session', sessionId };
  return { kind: 'day', workout: first };
}
