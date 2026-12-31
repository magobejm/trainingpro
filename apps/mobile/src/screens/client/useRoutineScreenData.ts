import { useMemo } from 'react';
import { useClientCalendarEventsQuery, useClientCalendarSessionsQuery } from '../../data/hooks/useClientCalendar';
import { usePhysicalTestSchedulesQuery } from '../../data/hooks/usePhysicalTests';
import { useClientRoutineQuery, useScheduledPlanDays } from '../../data/hooks/useClientRoutineQuery';
import {
  currentMicrocycleRange,
  formatLocalDate,
  getWeekDateRange,
  resolveNextScheduledWorkout,
  resolveRoutineWeekSchedule,
} from './routine-schedule.utils';

export function useRoutineScreenData() {
  const { data: routine, isLoading } = useClientRoutineQuery();
  const today = useMemo(() => new Date(), []);
  const todayStr = formatLocalDate(today);
  const weekRange = useMemo(
    () =>
      routine?.cycleStartsOn && routine.cycleDays
        ? currentMicrocycleRange(routine.cycleStartsOn, routine.cycleDays, todayStr)
        : getWeekDateRange(today),
    [routine?.cycleDays, routine?.cycleStartsOn, today, todayStr],
  );
  const calendarTo = useMemo(() => {
    const lookAhead = new Date(today);
    lookAhead.setDate(lookAhead.getDate() + 28);
    const lookAheadStr = formatLocalDate(lookAhead);
    return lookAheadStr > weekRange.to ? lookAheadStr : weekRange.to;
  }, [today, weekRange.to]);
  const calendarQuery = useClientCalendarEventsQuery(weekRange.from, calendarTo);
  const sessionsQuery = useClientCalendarSessionsQuery(todayStr, todayStr);
  const schedulesQuery = usePhysicalTestSchedulesQuery(todayStr, todayStr);
  const historicalDays = useScheduledPlanDays(
    (calendarQuery.data?.data ?? []).flatMap((event) =>
      event.planDayId && !routine?.planDays.some((day) => day.id === event.planDayId) ? [event.planDayId] : [],
    ),
  );
  const schedule = useMemo(() => {
    if (!routine) return null;
    return resolveRoutineWeekSchedule(
      [...routine.planDays, ...historicalDays],
      calendarQuery.data?.data ?? [],
      today,
      weekRange,
    );
  }, [calendarQuery.data?.data, historicalDays, routine, today, weekRange]);
  const nextWorkout = useMemo(() => {
    if (!routine) return null;
    return resolveNextScheduledWorkout([...routine.planDays, ...historicalDays], calendarQuery.data?.data ?? [], today);
  }, [calendarQuery.data?.data, historicalDays, routine, today]);
  const completedPlanDayIds = useMemo(() => {
    const ids = new Set<string>();
    for (const session of sessionsQuery.data ?? []) {
      if (session.status === 'COMPLETED' && session.planDayId) ids.add(session.planDayId);
    }
    return ids;
  }, [sessionsQuery.data]);

  return {
    completedPlanDayIds,
    isLoading,
    nextWorkout,
    routine,
    schedule,
    todayTest: schedulesQuery.data?.[0] ?? null,
  };
}
