import { formatClientHomeDate, resolveTodayPrimaryTarget } from '../client-home.helpers';
import type { RoutineWeekSchedule, ScheduledWorkout } from '../../../screens/client/routine-schedule.utils';

function workout(overrides: Partial<ScheduledWorkout> = {}): ScheduledWorkout {
  return {
    completed: false,
    date: '2026-12-11',
    planDayId: 'day-1',
    routineDay: null,
    sessionId: null,
    title: 'Torso A',
    ...overrides,
  };
}

describe('client-home helpers', () => {
  it('formats home date compactly on a single line without commas, periods, or "de"', () => {
    const tuesday = formatClientHomeDate(new Date(2026, 11, 22), 'es-ES').toLowerCase();
    expect(tuesday).toBe('martes 22 dic');
    expect(tuesday).not.toContain(',');
    expect(tuesday).not.toContain('.');
    expect(tuesday).not.toContain(' de ');

    expect(formatClientHomeDate(new Date(2026, 11, 11), 'es-ES').toLowerCase()).toBe('viernes 11 dic');
    expect(formatClientHomeDate(new Date(2026, 8, 30), 'es-ES').toLowerCase()).toBe('miércoles 30 sept');

    const enDate = formatClientHomeDate(new Date(2026, 11, 22), 'en-US').toLowerCase();
    expect(enDate).toBe('tuesday dec 22');
    expect(enDate).not.toContain(',');
    expect(enDate).not.toContain('.');
  });

  it('opens the week when today is started or was discarded but still linked', () => {
    const item = workout({ sessionId: 'sess-1' });
    const schedule: RoutineWeekSchedule = {
      isRestDay: false,
      mode: 'calendar',
      otherDays: [],
      today: item,
      todayWorkouts: [item],
    };
    expect(resolveTodayPrimaryTarget(schedule)).toEqual({ kind: 'calendar' });
  });

  it('opens a finished session directly', () => {
    const item = workout({ completed: true, sessionId: 'sess-1' });
    const schedule: RoutineWeekSchedule = {
      isRestDay: false,
      mode: 'calendar',
      otherDays: [],
      today: item,
      todayWorkouts: [item],
    };
    expect(resolveTodayPrimaryTarget(schedule)).toEqual({ kind: 'session', sessionId: 'sess-1' });
  });

  it('opens the week when today is scheduled and not finished yet', () => {
    const item = workout({ planDayId: 'day-2', sessionId: null, title: 'Pierna' });
    const schedule: RoutineWeekSchedule = {
      isRestDay: false,
      mode: 'calendar',
      otherDays: [],
      today: item,
      todayWorkouts: [item],
    };
    expect(resolveTodayPrimaryTarget(schedule)).toEqual({ kind: 'calendar' });
  });

  it('opens the week when another workout today is still open', () => {
    const done = workout({ completed: true, planDayId: 'day-1', sessionId: 'sess-1', title: 'Día 2' });
    const open = workout({ planDayId: 'day-2', sessionId: 'sess-2', title: 'Pata' });
    const schedule: RoutineWeekSchedule = {
      isRestDay: false,
      mode: 'calendar',
      otherDays: [],
      today: done,
      todayWorkouts: [done, open],
    };
    expect(resolveTodayPrimaryTarget(schedule)).toEqual({ kind: 'calendar' });
  });

  it('falls back to calendar on rest days or when no calendar workouts exist', () => {
    expect(resolveTodayPrimaryTarget(null)).toEqual({ kind: 'calendar' });
    expect(resolveTodayPrimaryTarget({ days: [], mode: 'assigned' })).toEqual({ kind: 'calendar' });
    expect(
      resolveTodayPrimaryTarget({ isRestDay: true, mode: 'calendar', otherDays: [], today: null, todayWorkouts: [] }),
    ).toEqual({ kind: 'calendar' });
  });
});
