import {
  sessionOutcome,
  sessionOutcomeRank as outcomeRank,
  workoutShift,
  type SessionOutcome,
  type WorkoutShift,
} from '@trainerpro/shared';
import type { ClientCalendarEvent, ClientSessionSummary } from '../../data/hooks/useClientCalendar';
import type { WeekStartDay } from '../../features/timers/rest-sound.types';

export type DayWorkout = {
  color: string | null;
  done: boolean;
  originDate: string | null;
  outcome: SessionOutcome;
  planDayId: string | null;
  sessionId: string | null;
  shift: WorkoutShift | null;
  skipReason: string | null;
  title: string;
};

export type DayCall = {
  initiatedBy: 'CLIENT' | 'COACH' | null;
  lastProposedBy: 'CLIENT' | 'COACH' | null;
  proposalId: string | null;
  status: 'accepted' | 'pending';
  time: string;
};

export type DayData = {
  hasCompleted: boolean;
  hasPlanned: boolean;
  hasMeeting: boolean;
  sessionId: string | null;
  sessionStatus: string | null;
  mood: number | null;
  originDate: string | null;
  planDayTitle: string | null;
  shift: WorkoutShift | null;
  workoutColor: string | null;
  coachNotes: string[];
  call: DayCall | null;
  scheduledCall: DayCall | null;
  clientNote: string | null;
  planDayId: string | null;
  physicalTest: { done: boolean; name: string; scheduleId: string } | null;
  workouts: DayWorkout[];
};

export type DayChipKind = 'call' | 'notes' | 'rest' | 'test' | 'workout';

export type DayChip = {
  color?: string | null;
  done?: boolean;
  extra?: number;
  kind: DayChipKind;
  text: string;
};

export type WorkoutChipTone = {
  backgroundColor: string;
  borderColor: string;
  borderWidth: number;
  color: string;
};

const WORKOUT_SOLID = '#2563eb';
const WORKOUT_TEXT = '#1d4ed8';
const WORKOUT_DARK_PLANNED_BG = '#172f50';
const WORKOUT_DARK_PLANNED_ACCENT = '#93c5fd';
const WORKOUT_ON_SOLID_LIGHT = '#ffffff';
const WORKOUT_ON_SOLID_DARK = '#f8fafc';

/** La planificada usa el color claro de la rutina: el texto tiene que ser oscuro para leerse. */
export function workoutChipTone(color: string | null | undefined, done: boolean, isDark = false): WorkoutChipTone {
  const stored = color && isLightColor(color) ? color : null;
  if (done || !stored) {
    const backgroundColor = color && !isLightColor(color) ? color : WORKOUT_SOLID;
    return {
      backgroundColor,
      borderColor: backgroundColor,
      borderWidth: 1,
      color: isDark ? WORKOUT_ON_SOLID_DARK : WORKOUT_ON_SOLID_LIGHT,
    };
  }
  if (isDark) {
    return {
      backgroundColor: WORKOUT_DARK_PLANNED_BG,
      borderColor: WORKOUT_DARK_PLANNED_ACCENT,
      borderWidth: 1,
      color: WORKOUT_DARK_PLANNED_ACCENT,
    };
  }
  return { backgroundColor: stored, borderColor: WORKOUT_SOLID, borderWidth: 1, color: WORKOUT_TEXT };
}

function isLightColor(hex: string): boolean {
  const raw = hex.trim().replace('#', '');
  const value =
    raw.length === 3
      ? raw
          .split('')
          .map((channel) => `${channel}${channel}`)
          .join('')
      : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return false;
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255 > 0.62;
}

export type GridCell = {
  date: Date;
  dateStr: string;
  isCurrentMonth: boolean;
};

export function toDateStr(d: Date): string {
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

const MON_WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
const SUN_WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

export type WeekdayKey = (typeof MON_WEEKDAYS)[number];

export function orderedWeekdayKeys(weekStart: WeekStartDay = 'mon'): readonly WeekdayKey[] {
  return weekStart === 'sun' ? SUN_WEEKDAYS : MON_WEEKDAYS;
}

export function buildWeekDates(date: Date, weekStart: WeekStartDay = 'mon'): Date[] {
  const day = date.getDay();
  const offset = weekStart === 'sun' ? day : (day + 6) % 7;
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate() - offset);
  return Array.from({ length: 7 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
}

export function monthGridRangeFor(month: Date, weekStart: WeekStartDay = 'mon'): { from: string; to: string } {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const startOffset = weekStart === 'sun' ? first.getDay() : (first.getDay() + 6) % 7;
  const start = new Date(first.getFullYear(), first.getMonth(), first.getDate() - startOffset);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 41);
  return { from: toDateStr(start), to: toDateStr(end) };
}

export function buildMonthGrid(month: Date, weekStart: WeekStartDay = 'mon'): GridCell[] {
  const year = month.getFullYear();
  const m = month.getMonth();
  const first = new Date(year, m, 1);
  const startOffset = weekStart === 'sun' ? first.getDay() : (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(1 - startOffset);
  const cells: GridCell[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    cells.push({ date: d, dateStr: toDateStr(d), isCurrentMonth: d.getMonth() === m });
  }
  const last7 = cells.slice(35);
  if (!last7.some((c) => c.isCurrentMonth)) return cells.slice(0, 35);
  return cells;
}

export function mergeDayData(events: ClientCalendarEvent[], sessions: ClientSessionSummary[]): Map<string, DayData> {
  const map = new Map<string, DayData>();
  const get = (key: string): DayData => map.get(key) ?? emptyDay();

  const canonicalSessions = new Map(
    events
      .filter((event) => event.type === 'workout' && event.planDayId && event.sessionId && event.outcome)
      .map((event) => [`${event.date.slice(0, 10)}|${event.planDayId}`, event.sessionId]),
  );
  for (const session of sessions) {
    const canonical = session.planDayId
      ? canonicalSessions.get(`${session.sessionDate.slice(0, 10)}|${session.planDayId}`)
      : undefined;
    if (canonical && canonical !== session.id) continue;
    const day = get(session.sessionDate.slice(0, 10));
    day.mood = session.postMood;
    day.sessionStatus = session.status;
    addWorkout(day, workoutFromSession(session));
    map.set(session.sessionDate.slice(0, 10), day);
  }

  for (const event of events) {
    const dateStr = event.date.slice(0, 10);
    const day = get(dateStr);
    applyEvent(day, event, dateStr);
    map.set(dateStr, day);
  }

  return map;
}

/** Orden fijo: test, entrenos o descanso, llamada y notas. Lo que no existe no sale. */
export function dayChips(data: DayData | undefined): DayChip[] {
  const chips: DayChip[] = [];
  if (data?.physicalTest) chips.push({ kind: 'test', text: data.physicalTest.name });
  chips.push(...workoutChips(data));
  if (data?.call || data?.scheduledCall || data?.hasMeeting) {
    chips.push({ kind: 'call', text: callChipText(data) });
  }
  if ((data?.coachNotes.length ?? 0) > 0 || data?.clientNote) chips.push({ kind: 'notes', text: '' });
  return chips;
}

export function weekDayLabel(data: DayData | undefined, restLabel: string, noteLabel: string): string {
  const titles = (data?.workouts ?? []).map((workout) => workout.title).filter(Boolean);
  const parts = [titles.length > 0 ? titles.join(' · ') : restLabel];
  if ((data?.coachNotes.length ?? 0) > 0 || data?.clientNote) parts.push(noteLabel);
  for (const time of callTimes(data)) parts.push(time);
  return parts.join(' · ');
}

function callTimes(data: DayData | undefined): string[] {
  const times: string[] = [];
  if (data?.scheduledCall?.time) times.push(data.scheduledCall.time);
  if (data?.call?.time && data.call.time !== data.scheduledCall?.time) times.push(data.call.time);
  return times;
}

function callChipText(data: DayData | undefined): string {
  return callTimes(data).join(' · ');
}

/** Avisos del día en curso: notas y llamadas, incluida la ya agendada. */
export function todayAttentionCount(events: ClientCalendarEvent[], today: Date): number {
  const key = toDateStr(today);
  const todays = events.filter((event) => event.date.slice(0, 10) === key);
  let count = 0;
  if (todays.some((event) => event.type === 'client_note' && event.content)) count += 1;
  if (todays.some((event) => event.type === 'note' && event.content)) count += 1;
  if (todays.some((event) => event.type === 'call' && event.callStatus === 'pending')) count += 1;
  if (todays.some((event) => event.type === 'call' && event.callStatus !== 'pending' && event.time)) count += 1;
  return count;
}

export type PlanDayView = {
  on?: string;
  outcome: SessionOutcome;
  performed: boolean;
  sessionId: string | null;
  skipReason: string | null;
};

export const MOOD_EMOJI: Record<number, string> = {
  1: '😫',
  2: '😟',
  3: '😐',
  4: '🙂',
  5: '😄',
};

function emptyDay(): DayData {
  return {
    call: null,
    clientNote: null,
    coachNotes: [],
    hasCompleted: false,
    hasMeeting: false,
    hasPlanned: false,
    mood: null,
    originDate: null,
    physicalTest: null,
    planDayId: null,
    planDayTitle: null,
    scheduledCall: null,
    sessionId: null,
    sessionStatus: null,
    shift: null,
    workoutColor: null,
    workouts: [],
  };
}

function workoutFromSession(session: ClientSessionSummary): DayWorkout {
  const outcome = session.outcome ?? sessionOutcome(session);
  return {
    color: null,
    done: outcome === 'done',
    originDate: null,
    outcome,
    planDayId: session.planDayId,
    sessionId: session.id,
    shift: null,
    skipReason: session.skipReason ?? null,
    title: session.planDayTitle ?? '',
  };
}

function applyEvent(day: DayData, event: ClientCalendarEvent, dateStr: string): void {
  if (event.type === 'workout') addWorkout(day, workoutFromEvent(event, dateStr));
  if (event.type === 'physical_test') {
    day.physicalTest = {
      done: Boolean(event.isCompleted),
      name: event.title ?? '',
      scheduleId: event.scheduleId ?? event.id,
    };
  }
  if (event.type === 'note' && event.content) day.coachNotes.push(event.content);
  if (event.type === 'call' && event.time) rememberCall(day, event);
  if (event.type === 'client_note' && event.content) day.clientNote = event.content;
  if (event.type === 'reminder') day.hasMeeting = true;
}

function workoutFromEvent(event: ClientCalendarEvent, dateStr: string): DayWorkout {
  const outcome = event.outcome ?? (event.isCompleted ? 'done' : 'pending');
  const shift = outcome === 'done' || outcome === 'incomplete' ? workoutShift(dateStr, event.originDate) : null;
  return {
    color: event.color,
    done: outcome === 'done',
    originDate: shift ? (event.originDate ?? null) : null,
    outcome,
    planDayId: event.planDayId,
    sessionId: event.sessionId ?? null,
    shift,
    skipReason: event.skipReason ?? null,
    title: (event.planDayTitle ?? event.title ?? '').trim(),
  };
}

function addWorkout(day: DayData, workout: DayWorkout): void {
  const same = day.workouts.find((item) => sameWorkout(item, workout));
  if (same) mergeWorkout(same, workout);
  else day.workouts.push(workout);
  const first = day.workouts[0];
  day.planDayId = first?.planDayId ?? null;
  day.planDayTitle = first?.title || null;
  day.sessionId = day.workouts.find((item) => item.sessionId)?.sessionId ?? null;
  day.hasCompleted = day.workouts.some((item) => item.done);
  day.hasPlanned = day.workouts.some((item) => !item.done);
  day.workoutColor = day.workouts.find((item) => item.color)?.color ?? null;
  const shifted = day.workouts.find((item) => item.shift);
  day.shift = shifted?.shift ?? null;
  day.originDate = shifted?.originDate ?? null;
}

function sameWorkout(item: DayWorkout, workout: DayWorkout): boolean {
  if (workout.sessionId && item.sessionId && workout.sessionId === item.sessionId) return true;
  if (workout.planDayId && item.planDayId) return item.planDayId === workout.planDayId;
  if (workout.sessionId || item.sessionId) return false;
  return !workout.planDayId && !item.planDayId && Boolean(workout.title) && item.title === workout.title;
}

function mergeWorkout(item: DayWorkout, workout: DayWorkout): void {
  const rankDifference = outcomeRank(workout.outcome) - outcomeRank(item.outcome);
  const wins =
    rankDifference > 0 || (rankDifference === 0 && (workout.sessionId ?? '').localeCompare(item.sessionId ?? '') >= 0);
  if (wins) {
    item.done = workout.outcome === 'done';
    item.outcome = workout.outcome;
    item.skipReason = workout.skipReason;
    if (workout.sessionId) item.sessionId = workout.sessionId;
  }
  if (workout.title) item.title = workout.title;
  if (workout.planDayId) item.planDayId = workout.planDayId;
  if (workout.color) item.color = workout.color;
  if (workout.shift) {
    item.shift = workout.shift;
    item.originDate = workout.originDate;
  }
}

function rememberCall(day: DayData, event: ClientCalendarEvent): void {
  const call = callFromEvent(event);
  if (call.status === 'accepted') day.scheduledCall = call;
  if (keepsCall(day, event)) day.call = call;
}

function keepsCall(day: DayData, event: ClientCalendarEvent): boolean {
  return day.call?.status !== 'pending' || event.callStatus === 'pending';
}

function callFromEvent(event: ClientCalendarEvent): DayCall {
  return {
    initiatedBy: event.initiatedBy ?? null,
    lastProposedBy: event.lastProposedBy ?? null,
    proposalId: event.proposalId ?? null,
    status: event.callStatus === 'pending' ? 'pending' : 'accepted',
    time: event.time ?? '',
  };
}

function workoutChips(data: DayData | undefined): DayChip[] {
  const workouts = data?.workouts ?? [];
  if (workouts.length === 0) return [{ kind: 'rest', text: '' }];
  const visible: DayChip[] = workouts.slice(0, 2).map((workout) => ({
    color: workout.color,
    done: workout.done,
    kind: 'workout',
    text: workout.title,
  }));
  if (workouts.length > 2) visible.push({ extra: workouts.length - 2, kind: 'workout', text: '' });
  return visible;
}
