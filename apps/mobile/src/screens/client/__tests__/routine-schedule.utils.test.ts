import type { ClientRoutineDay } from '../../../data/hooks/useClientRoutineQuery';
import type { ClientCalendarEvent } from '../../../data/hooks/useClientCalendar';
import {
  currentMicrocycleRange,
  describePendingMove,
  formatLocalDate,
  formatNextWorkoutDateLabel,
  formatScheduledDateLabel,
  getWeekDateRange,
  isPlaceholderRoutineDay,
  isSelectedPlanDayScheduledForToday,
  resolveDayStartGate,
  resolveNextScheduledWorkout,
  resolveRoutineWeekSchedule,
  restDayCardSubtitle,
  scheduledTitleForToday,
  scheduledWorkoutToRoutineDay,
} from '../routine-schedule.utils';

describe('routine-schedule.utils dates', () => {
  it('formats local dates without UTC drift', () => {
    expect(formatLocalDate(new Date(2026, 8, 1))).toBe('2026-09-01');
  });

  it('builds monday-sunday week ranges', () => {
    expect(getWeekDateRange(new Date(2026, 8, 1))).toEqual({
      from: '2026-08-31',
      to: '2026-09-06',
    });
  });

  it('keeps the current microcycle, from its start through its last day', () => {
    expect(currentMicrocycleRange('2026-10-30', 7, '2026-11-19')).toEqual({
      from: '2026-11-13',
      to: '2026-11-19',
    });
  });

  it('formats scheduled date labels with day and month', () => {
    const label = formatScheduledDateLabel('2026-09-03', 'es-ES').toLowerCase();
    expect(label).toContain('3');
    expect(label).toContain('septiembre');
  });

  it('formats the next workout date as weekday and day number', () => {
    expect(formatNextWorkoutDateLabel('2026-12-23', 'es-ES').toLowerCase()).toBe('miércoles 23');
  });
});

describe('routine-schedule.utils next workout on rest days', () => {
  const planDays: ClientRoutineDay[] = [
    {
      dayIndex: 1,
      exercises: [],
      id: 'day-1',
      notes: null,
      title: 'Pata',
    },
    {
      dayIndex: 2,
      exercises: [],
      id: 'day-2',
      notes: null,
      title: 'Día 2',
    },
  ];

  const calendarEvent = (overrides: Partial<ClientCalendarEvent>): ClientCalendarEvent => ({
    color: null,
    content: null,
    date: '2026-12-19',
    id: 'event-1',
    planDayId: 'day-1',
    planDayTitle: 'Pata',
    time: null,
    title: 'Pata',
    type: 'workout',
    ...overrides,
  });

  const translate = (key: string, options?: Record<string, unknown>) => {
    if (key === 'mobile.client.routine.restDayHint') {
      return 'Hoy no tienes entrenamiento programado en tu calendario.';
    }
    if (key === 'mobile.client.routine.nextWorkout') {
      return `Próximo: ${String(options?.title)}, ${String(options?.date)}`;
    }
    return key;
  };

  it('picks the next later workout and skips earlier days in the same week', () => {
    const next = resolveNextScheduledWorkout(
      planDays,
      [
        calendarEvent({ date: '2026-12-18', id: 'past', planDayId: 'day-1', planDayTitle: 'Pata', title: 'Pata' }),
        calendarEvent({ date: '2026-12-23', id: 'next', planDayId: 'day-2', planDayTitle: 'Día 2', title: 'Día 2' }),
      ],
      new Date(2026, 11, 19),
    );

    expect(next?.title).toBe('Día 2');
    expect(next?.date).toBe('2026-12-23');
  });

  it('returns null when no later workout remains', () => {
    const next = resolveNextScheduledWorkout(
      planDays,
      [calendarEvent({ date: '2026-12-18', id: 'past' })],
      new Date(2026, 11, 19),
    );
    expect(next).toBeNull();
  });

  it('describes the next workout with title and weekday date', () => {
    const next = resolveNextScheduledWorkout(
      planDays,
      [calendarEvent({ date: '2026-12-23', id: 'next', planDayId: 'day-2', planDayTitle: 'Día 2', title: 'Día 2' })],
      new Date(2026, 11, 19),
    );
    expect(restDayCardSubtitle(next, translate, 'es-ES')).toBe('Próximo: Día 2, miércoles 23');
  });

  it('keeps the current rest-day hint when no later workout remains', () => {
    expect(restDayCardSubtitle(null, translate, 'es-ES')).toBe('Hoy no tienes entrenamiento programado en tu calendario.');
  });
});

describe('routine-schedule.utils calendar matching', () => {
  const planDays: ClientRoutineDay[] = [
    {
      dayIndex: 1,
      exercises: [{ displayName: 'Squat', id: 'ex-1', sortOrder: 0 } as ClientRoutineDay['exercises'][number]],
      id: 'day-1',
      notes: null,
      title: 'Day 1 - Lower Body',
    },
    {
      dayIndex: 2,
      exercises: [],
      id: 'day-2',
      notes: null,
      title: 'Day 2 - Upper Body',
    },
  ];

  const calendarEvent = (overrides: Partial<ClientCalendarEvent>): ClientCalendarEvent => ({
    color: null,
    content: null,
    date: '2026-09-01',
    id: 'event-1',
    planDayId: 'day-1',
    planDayTitle: 'Day 1 - Lower Body',
    time: null,
    title: 'Day 1 - Lower Body',
    type: 'workout',
    ...overrides,
  });

  it('uses calendar workouts for today and other days in the same week', () => {
    const schedule = resolveRoutineWeekSchedule(
      planDays,
      [
        calendarEvent({
          date: '2026-09-01',
          id: 'today',
          planDayId: 'legacy-day',
          planDayTitle: 'Legacy Day 2',
          title: 'Legacy Day 2',
        }),
        calendarEvent({ date: '2026-09-03', id: 'other', planDayId: 'day-2', planDayTitle: 'Day 2 - Upper Body' }),
      ],
      new Date(2026, 8, 1),
    );

    expect(schedule.mode).toBe('calendar');
    if (schedule.mode !== 'calendar') return;
    expect(schedule.today?.planDayId).toBe('legacy-day');
    expect(schedule.today?.routineDay).toBeNull();
    expect(schedule.today?.title).toBe('Legacy Day 2');
    expect(schedule.isRestDay).toBe(false);
    expect(schedule.otherDays).toHaveLength(1);
    expect(schedule.otherDays[0]?.planDayId).toBe('day-2');
  });

  it('marks rest days when the week has workouts but not today', () => {
    const schedule = resolveRoutineWeekSchedule(
      planDays,
      [calendarEvent({ date: '2026-09-03', id: 'other', planDayId: 'day-2' })],
      new Date(2026, 8, 1),
    );

    expect(schedule.mode).toBe('calendar');
    if (schedule.mode !== 'calendar') return;
    expect(schedule.isRestDay).toBe(true);
    expect(schedule.today).toBeNull();
  });

  it('falls back to the assigned routine when the week has no calendar workouts', () => {
    const schedule = resolveRoutineWeekSchedule(planDays, [], new Date(2026, 8, 1));
    expect(schedule).toEqual({ mode: 'assigned', days: planDays });
  });

  it('matches assigned plan days by title when calendar events omit planDayId', () => {
    const schedule = resolveRoutineWeekSchedule(
      planDays,
      [
        calendarEvent({
          date: '2026-09-01',
          id: 'today',
          planDayId: null,
          planDayTitle: 'Day 1 - Lower Body',
          title: 'Día 1',
        }),
      ],
      new Date(2026, 8, 1),
    );

    expect(schedule.mode).toBe('calendar');
    if (schedule.mode !== 'calendar') return;
    expect(schedule.today?.planDayId).toBe('day-1');
    expect(schedule.today?.routineDay?.exercises).toHaveLength(1);
  });
});

describe('routine-schedule.utils renamed days', () => {
  const planDays: ClientRoutineDay[] = [
    {
      dayIndex: 1,
      exercises: [{ displayName: 'Squat', id: 'ex-1', sortOrder: 0 } as ClientRoutineDay['exercises'][number]],
      id: 'day-1',
      notes: null,
      title: 'Day 1 - Lower Body',
    },
    {
      dayIndex: 2,
      exercises: [],
      id: 'day-2',
      notes: null,
      title: 'Day 2 - Upper Body',
    },
  ];

  const calendarEvent = (overrides: Partial<ClientCalendarEvent>): ClientCalendarEvent => ({
    color: null,
    content: null,
    date: '2026-09-01',
    id: 'event-1',
    planDayId: 'day-1',
    planDayTitle: 'Day 1 - Lower Body',
    time: null,
    title: 'Day 1 - Lower Body',
    type: 'workout',
    ...overrides,
  });

  it('matches renamed plan days when calendar still uses generic day labels', () => {
    const renamedDays: ClientRoutineDay[] = [
      {
        dayIndex: 1,
        exercises: [{ displayName: 'Squat', id: 'ex-1', sortOrder: 0 } as ClientRoutineDay['exercises'][number]],
        id: 'day-1',
        notes: null,
        title: 'Pata',
      },
      {
        dayIndex: 2,
        exercises: [],
        id: 'day-2',
        notes: null,
        title: 'Día 2',
      },
    ];

    const schedule = resolveRoutineWeekSchedule(
      renamedDays,
      [calendarEvent({ date: '2026-09-08', id: 'other', planDayId: null, planDayTitle: undefined, title: 'Día 1' })],
      new Date(2026, 8, 7),
    );

    expect(schedule.mode).toBe('calendar');
    if (schedule.mode !== 'calendar') return;
    expect(schedule.otherDays[0]?.planDayId).toBe('day-1');
    expect(schedule.otherDays[0]?.routineDay?.title).toBe('Pata');
    expect(schedule.otherDays[0]?.routineDay?.exercises).toHaveLength(1);
  });

  it('builds a preview day from calendar data when the plan day is outside the assigned routine', () => {
    const workout = scheduledWorkoutToRoutineDay({
      completed: false,
      date: '2026-09-01',
      planDayId: 'legacy-day',
      routineDay: null,
      sessionId: null,
      title: 'Legacy Day 2',
    });

    expect(workout.id).toBe('legacy-day');
    expect(workout.title).toBe('Legacy Day 2');
    expect(workout.exercises).toEqual([]);
  });

  it('detects when selected plan day matches today schedule', () => {
    const schedule = resolveRoutineWeekSchedule(
      planDays,
      [calendarEvent({ date: '2026-09-01', id: 'today', planDayId: 'day-1' })],
      new Date(2026, 8, 1),
    );

    expect(isSelectedPlanDayScheduledForToday('day-1', schedule)).toBe(true);
    expect(isSelectedPlanDayScheduledForToday('day-2', schedule)).toBe(false);
  });

  it('requires confirmation when the week has no calendar workouts', () => {
    const schedule = resolveRoutineWeekSchedule(planDays, [], new Date(2026, 8, 1));
    expect(schedule.mode).toBe('assigned');
    expect(isSelectedPlanDayScheduledForToday('day-1', schedule)).toBe(false);
    expect(isSelectedPlanDayScheduledForToday('day-2', schedule)).toBe(false);
  });

  it('requires confirmation when the schedule is missing', () => {
    expect(isSelectedPlanDayScheduledForToday('day-1', null)).toBe(false);
  });

  it('names the workout scheduled for today', () => {
    const schedule = resolveRoutineWeekSchedule(
      planDays,
      [calendarEvent({ date: '2026-09-01', id: 'today', planDayId: 'day-1' })],
      new Date(2026, 8, 1),
    );
    expect(scheduledTitleForToday(schedule)).toBe('Day 1 - Lower Body');
    expect(scheduledTitleForToday(resolveRoutineWeekSchedule(planDays, [], new Date(2026, 8, 1)))).toBeNull();
  });
});

describe('resolveDayStartGate', () => {
  const todayEvent: ClientCalendarEvent = {
    color: null,
    content: null,
    date: '2026-09-01',
    id: 'today',
    planDayId: 'day-1',
    planDayTitle: 'Pata',
    time: null,
    title: 'Pata',
    type: 'workout',
  };
  const calendarSchedule = resolveRoutineWeekSchedule(
    [
      {
        dayIndex: 1,
        exercises: [],
        id: 'day-1',
        notes: null,
        title: 'Pata',
      },
      {
        dayIndex: 2,
        exercises: [],
        id: 'day-2',
        notes: null,
        title: 'Día 2',
      },
    ],
    [todayEvent],
    new Date(2026, 8, 1),
  );

  it('asks before starting or continuing a day that is not scheduled today', () => {
    expect(
      resolveDayStartGate({
        calendarLoading: false,
        selectedPlanDayId: 'day-2',
        schedule: calendarSchedule,
        sessions: [{ planDayId: 'day-2', status: 'IN_PROGRESS' }],
      }),
    ).toBe('confirm');
    expect(
      resolveDayStartGate({
        calendarLoading: false,
        selectedPlanDayId: 'day-2',
        schedule: null,
        sessions: [],
      }),
    ).toBe('confirm');
  });

  it('resumes only when the open session is the day scheduled for today', () => {
    expect(
      resolveDayStartGate({
        calendarLoading: false,
        selectedPlanDayId: 'day-1',
        schedule: calendarSchedule,
        sessions: [{ planDayId: 'day-1', status: 'IN_PROGRESS' }],
      }),
    ).toBe('resume');
  });

  it('starts without asking when the selected day is the one scheduled for today', () => {
    expect(
      resolveDayStartGate({
        calendarLoading: false,
        selectedPlanDayId: 'day-1',
        schedule: calendarSchedule,
        sessions: [],
      }),
    ).toBe('start');
  });

  it('does not block another plan day when a different one is already done today', () => {
    expect(
      resolveDayStartGate({
        calendarLoading: false,
        selectedPlanDayId: 'day-2',
        schedule: calendarSchedule,
        sessions: [{ planDayId: 'day-1', status: 'COMPLETED' }],
      }),
    ).toBe('confirm');
  });
});

describe('several workouts on one day', () => {
  const days: ClientRoutineDay[] = [
    { dayIndex: 1, exercises: [], id: 'day-1', notes: null, title: 'Pierna' },
    { dayIndex: 2, exercises: [], id: 'day-2', notes: null, title: 'Empuje' },
  ];

  function workout(overrides: Partial<ClientCalendarEvent>): ClientCalendarEvent {
    return {
      color: null,
      content: null,
      date: '2026-09-01',
      id: 'event-1',
      planDayId: 'day-1',
      planDayTitle: 'Pierna',
      time: null,
      title: 'Pierna',
      type: 'workout',
      ...overrides,
    };
  }

  it('keeps two workouts planned on the same day', () => {
    const schedule = resolveRoutineWeekSchedule(
      days,
      [workout({ id: 'one' }), workout({ id: 'two', planDayId: 'day-2', planDayTitle: 'Empuje', title: 'Empuje' })],
      new Date(2026, 8, 1),
    );
    expect(schedule.mode).toBe('calendar');
    if (schedule.mode !== 'calendar') return;
    expect(schedule.todayWorkouts).toHaveLength(2);
    expect(schedule.otherDays).toHaveLength(0);
  });

  it('describes moving the nearest pending workout, or an unplanned session', () => {
    const moved = describePendingMove(
      [
        workout({ date: '2026-08-30', id: 'past', planDayId: 'day-2' }),
        workout({ date: '2026-09-04', id: 'future', planDayId: 'day-2' }),
      ],
      days,
      'day-2',
      new Date(2026, 8, 1),
    );
    expect(moved).toEqual({ fromDate: '2026-08-30', kind: 'move' });
    expect(describePendingMove([], days, 'day-2', new Date(2026, 8, 1))).toEqual({ fromDate: null, kind: 'unplanned' });
  });
});

describe('isPlaceholderRoutineDay', () => {
  it('distinguishes uncached scheduled placeholders from real empty or populated days', () => {
    const placeholder = scheduledWorkoutToRoutineDay({
      completed: false,
      date: '2026-09-01',
      planDayId: 'legacy-day',
      routineDay: null,
      sessionId: null,
      title: 'Legacy Day 2',
    });
    const emptyLoaded: ClientRoutineDay = { dayIndex: 1, exercises: [], id: 'day-empty', notes: null, title: 'Vacío' };
    const populated: ClientRoutineDay = {
      dayIndex: 1,
      exercises: [{ displayName: 'Squat', id: 'ex-1', sortOrder: 0 } as ClientRoutineDay['exercises'][number]],
      id: 'day-1',
      notes: null,
      title: 'Pierna',
    };

    expect(isPlaceholderRoutineDay(placeholder)).toBe(true);
    expect(isPlaceholderRoutineDay(emptyLoaded)).toBe(false);
    expect(isPlaceholderRoutineDay(populated)).toBe(false);
  });
});
