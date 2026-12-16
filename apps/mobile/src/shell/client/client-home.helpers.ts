import { getCurrentLocale } from '../../i18n/locale';
import { finishedSessionId, type RoutineWeekSchedule } from '../../screens/client/routine-schedule.utils';

export type TodayPrimaryTarget = { kind: 'session'; sessionId: string } | { kind: 'calendar' };

/** Formats the client home date including weekday, day, and month name (e.g. "viernes 11 de diciembre"). */
export function formatClientHomeDate(date: Date, locale = getCurrentLocale()): string {
  return date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/,/g, '');
}

/** Today's card opens the week. It opens a session only when every workout today is already finished. */
export function resolveTodayPrimaryTarget(schedule: RoutineWeekSchedule | null): TodayPrimaryTarget {
  if (schedule?.mode !== 'calendar' || schedule.todayWorkouts.length === 0) {
    return { kind: 'calendar' };
  }
  if (schedule.todayWorkouts.some((workout) => !finishedSessionId(workout))) {
    return { kind: 'calendar' };
  }
  const sessionId = finishedSessionId(schedule.todayWorkouts[0]!);
  return sessionId ? { kind: 'session', sessionId } : { kind: 'calendar' };
}
