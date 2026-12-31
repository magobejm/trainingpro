import { microcycleIndex, microcycleStart } from '@trainerpro/shared';
import { getCurrentLocale } from '../../i18n/locale';
import type { ClientRoutineDay } from '../../data/hooks/useClientRoutineQuery';
import type { ClientCalendarEvent } from '../../data/hooks/useClientCalendar';

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMoveWindowRange(date: Date): { from: string; to: string } {
  const from = new Date(date);
  from.setDate(from.getDate() - 28);
  const to = new Date(date);
  to.setDate(to.getDate() + 28);
  return { from: formatLocalDate(from), to: formatLocalDate(to) };
}

export function currentMicrocycleRange(
  cycleStartsOn: string,
  cycleDays: number,
  today: string,
): { from: string; to: string } {
  const index = Math.max(0, microcycleIndex(cycleStartsOn, today, cycleDays));
  const from = microcycleStart(cycleStartsOn, index, cycleDays);
  const next = new Date(`${microcycleStart(cycleStartsOn, index + 1, cycleDays)}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() - 1);
  return { from, to: next.toISOString().slice(0, 10) };
}

export function getWeekDateRange(date: Date): { from: string; to: string } {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return { from: formatLocalDate(start), to: formatLocalDate(end) };
}

export type ScheduledWorkout = {
  completed: boolean;
  date: string;
  planDayId: string;
  routineDay: ClientRoutineDay | null;
  sessionId: string | null;
  title: string;
};

export type RoutineWeekSchedule =
  | {
      mode: 'assigned';
      days: ClientRoutineDay[];
    }
  | {
      isRestDay: boolean;
      mode: 'calendar';
      otherDays: ScheduledWorkout[];
      today: ScheduledWorkout | null;
      todayWorkouts: ScheduledWorkout[];
    };

function resolveWorkoutTitle(event: ClientCalendarEvent): string {
  return event.planDayTitle ?? event.title ?? '—';
}

const DAY_INDEX_TITLE = /\b(?:d[ií]a|day)\s*(\d+)\b/i;

function parseDayIndexFromCalendarTitle(title: string): number | null {
  const match = title.trim().match(DAY_INDEX_TITLE);
  if (!match?.[1]) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function resolvePlanDayFromCalendarEvent(event: ClientCalendarEvent, planDays: ClientRoutineDay[]): ClientRoutineDay | null {
  if (event.planDayId) {
    const byId = planDays.find((day) => day.id === event.planDayId);
    return byId ?? null;
  }

  const title = resolveWorkoutTitle(event).trim();
  if (!title || title === '—') return null;

  const exact = planDays.find((day) => day.title === title);
  if (exact) return exact;

  const partial = planDays.find((day) => title.includes(day.title) || day.title.includes(title));
  if (partial) return partial;

  const dayIndex = parseDayIndexFromCalendarTitle(title);
  if (dayIndex != null) {
    const byIndex = planDays.find((day) => day.dayIndex === dayIndex);
    if (byIndex) return byIndex;
  }

  return null;
}

/** A finished workout opens its session. A started or discarded one stays on the day view. */
export function finishedSessionId(workout: ScheduledWorkout): string | null {
  return workout.completed && workout.sessionId ? workout.sessionId : null;
}

function buildScheduledWorkout(event: ClientCalendarEvent, planDays: ClientRoutineDay[]): ScheduledWorkout {
  const title = resolveWorkoutTitle(event);
  const matchedDay = resolvePlanDayFromCalendarEvent(event, planDays);

  return {
    completed: event.isCompleted === true || event.outcome === 'done',
    date: event.date.slice(0, 10),
    planDayId: matchedDay?.id ?? event.planDayId ?? '',
    routineDay: matchedDay,
    sessionId: event.sessionId ?? null,
    title,
  };
}

function listWeekWorkouts(
  calendarEvents: ClientCalendarEvent[],
  planDays: ClientRoutineDay[],
  date: Date,
  range?: { from: string; to: string },
): ScheduledWorkout[] {
  const { from, to } = range ?? getWeekDateRange(date);
  const seen = new Set<string>();
  const workouts: ScheduledWorkout[] = [];

  for (const event of calendarEvents) {
    if (event.type !== 'workout') continue;
    const eventDate = event.date.slice(0, 10);
    if (eventDate < from || eventDate > to) continue;
    const key = `${eventDate}|${event.planDayId ?? event.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    workouts.push(buildScheduledWorkout(event, planDays));
  }

  return workouts.sort((a, b) => a.date.localeCompare(b.date));
}

export function resolveRoutineWeekSchedule(
  planDays: ClientRoutineDay[],
  calendarEvents: ClientCalendarEvent[],
  date: Date,
  range?: { from: string; to: string },
): RoutineWeekSchedule {
  const weekWorkouts = listWeekWorkouts(calendarEvents, planDays, date, range);
  if (weekWorkouts.length === 0) {
    return { mode: 'assigned', days: planDays };
  }

  const todayStr = formatLocalDate(date);
  const todayWorkouts = weekWorkouts.filter((workout) => workout.date === todayStr);

  return {
    isRestDay: todayWorkouts.length === 0,
    mode: 'calendar',
    otherDays: weekWorkouts.filter((workout) => workout.date !== todayStr),
    today: todayWorkouts[0] ?? null,
    todayWorkouts,
  };
}

export function scheduledWorkoutToRoutineDay(workout: ScheduledWorkout): ClientRoutineDay {
  if (workout.routineDay) return workout.routineDay;
  return {
    dayIndex: 0,
    exercises: [],
    id: workout.planDayId,
    notes: null,
    title: workout.title,
  };
}

/** Scheduled workout opened before its plan day has loaded from cache or API. */
export function isPlaceholderRoutineDay(day: ClientRoutineDay): boolean {
  return day.dayIndex === 0 && day.exercises.length === 0 && (day.warmups?.length ?? 0) === 0;
}

export function formatScheduledDateLabel(dateStr: string, locale = getCurrentLocale()): string {
  const parts = dateStr.split('-').map(Number);
  const year = parts[0] ?? 0;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/,/g, '');
}

export function formatNextWorkoutDateLabel(dateStr: string, locale = getCurrentLocale()): string {
  const parts = dateStr.split('-').map(Number);
  const year = parts[0] ?? 0;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric' }).replace(/,/g, '');
}

export function resolveNextScheduledWorkout(
  planDays: ClientRoutineDay[],
  calendarEvents: ClientCalendarEvent[],
  date: Date,
): ScheduledWorkout | null {
  const todayStr = formatLocalDate(date);
  const seen = new Set<string>();
  const workouts: ScheduledWorkout[] = [];

  for (const event of calendarEvents) {
    if (event.type !== 'workout') continue;
    const eventDate = event.date.slice(0, 10);
    if (eventDate <= todayStr) continue;
    const key = `${eventDate}|${event.planDayId ?? event.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    workouts.push(buildScheduledWorkout(event, planDays));
  }

  workouts.sort((left, right) => left.date.localeCompare(right.date));
  const first = workouts[0];
  if (!first) return null;
  const sameDay = workouts.filter((workout) => workout.date === first.date);
  if (sameDay.length === 1) return first;
  return {
    ...first,
    title: sameDay
      .map((workout) => workout.title)
      .filter(Boolean)
      .join(' · '),
  };
}

export function restDayCardSubtitle(
  next: ScheduledWorkout | null,
  t: (key: string, options?: Record<string, unknown>) => string,
  locale = getCurrentLocale(),
): string {
  if (!next) return t('mobile.client.routine.restDayHint');
  return t('mobile.client.routine.nextWorkout', {
    date: formatNextWorkoutDateLabel(next.date, locale),
    title: next.title,
  });
}

export function isSelectedPlanDayScheduledForToday(
  selectedPlanDayId: string,
  schedule: RoutineWeekSchedule | null,
): boolean {
  if (!schedule || schedule.mode === 'assigned') {
    return false;
  }
  return schedule.todayWorkouts.some((workout) => workoutPlanDayId(workout) === selectedPlanDayId);
}

function workoutPlanDayId(workout: ScheduledWorkout): string {
  return workout.planDayId || workout.routineDay?.id || '';
}

export function scheduledTitleForToday(schedule: RoutineWeekSchedule | null): string | null {
  if (!schedule || schedule.mode !== 'calendar' || schedule.todayWorkouts.length === 0) return null;
  const titles = schedule.todayWorkouts.map((workout) => workout.title).filter(Boolean);
  return titles.length > 0 ? titles.join(' · ') : null;
}

export function describePendingMove(
  events: ClientCalendarEvent[],
  planDays: ClientRoutineDay[],
  selectedPlanDayId: string,
  today: Date,
): { fromDate: string | null; kind: 'move' | 'scheduled' | 'unplanned' } {
  const todayKey = formatLocalDate(today);
  const pending = events.filter((event) => isPendingPlanDay(event, planDays, selectedPlanDayId));
  if (pending.some((event) => eventKey(event) === todayKey)) {
    return { fromDate: null, kind: 'scheduled' };
  }
  const candidates = pending
    .filter((event) => eventKey(event) !== todayKey)
    .sort((left, right) => compareNearness(todayKey, eventKey(left), eventKey(right)));
  const nearest = candidates[0];
  if (!nearest) return { fromDate: null, kind: 'unplanned' };
  return { fromDate: eventKey(nearest), kind: 'move' };
}

function eventKey(event: ClientCalendarEvent): string {
  return event.date.slice(0, 10);
}

function isPendingPlanDay(event: ClientCalendarEvent, planDays: ClientRoutineDay[], selectedPlanDayId: string): boolean {
  if (event.type !== 'workout' || event.isCompleted) return false;
  const matched = resolvePlanDayFromCalendarEvent(event, planDays);
  return (matched?.id ?? event.planDayId) === selectedPlanDayId;
}

function compareNearness(todayKey: string, leftKey: string, rightKey: string): number {
  const leftDistance = Math.abs(Date.parse(`${leftKey}T00:00:00`) - Date.parse(`${todayKey}T00:00:00`));
  const rightDistance = Math.abs(Date.parse(`${rightKey}T00:00:00`) - Date.parse(`${todayKey}T00:00:00`));
  if (leftDistance !== rightDistance) return leftDistance - rightDistance;
  return leftKey.localeCompare(rightKey);
}

export type DayStartGate = 'blocked' | 'confirm' | 'resume' | 'start';

export function resolveDayStartGate(input: {
  calendarLoading: boolean;
  selectedPlanDayId: string;
  schedule: RoutineWeekSchedule | null;
  sessions: Array<{ planDayId: string | null; status: string | null }>;
}): DayStartGate {
  if (input.calendarLoading) return 'blocked';
  const mine = input.sessions.find((session) => session.planDayId === input.selectedPlanDayId);
  if (mine?.status === 'COMPLETED') return 'blocked';

  const scheduledToday = isSelectedPlanDayScheduledForToday(input.selectedPlanDayId, input.schedule);
  if (mine?.status === 'IN_PROGRESS' && scheduledToday) return 'resume';
  if (!scheduledToday) return 'confirm';
  return 'start';
}

/** @deprecated Use resolveRoutineWeekSchedule */
export function resolvePlanDayForDate(
  planDays: ClientRoutineDay[],
  calendarEvents: ClientCalendarEvent[],
  date: Date,
): ClientRoutineDay | null {
  const schedule = resolveRoutineWeekSchedule(planDays, calendarEvents, date);
  if (schedule.mode === 'assigned') {
    return planDays[0] ?? null;
  }
  if (schedule.today) {
    return scheduledWorkoutToRoutineDay(schedule.today);
  }
  return null;
}
