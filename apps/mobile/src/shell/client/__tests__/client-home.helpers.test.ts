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
  it('formats home date including weekday, day, and month name', () => {
    const esDate = formatClientHomeDate(new Date(2026, 11, 11), 'es-ES').toLowerCase();
    expect(esDate).toContain('11');
    expect(esDate).toContain('diciembre');

    const enDate = formatClientHomeDate(new Date(2026, 11, 11), 'en-US').toLowerCase();
    expect(enDate).toContain('11');
    expect(enDate).toContain('december');
  });

  it('opens the day when today is started or was discarded but still linked', () => {
    const item = workout({ sessionId: 'sess-1' });
    const schedule: RoutineWeekSchedule = {
      isRestDay: false,
      mode: 'calendar',
      otherDays: [],
      today: item,
      todayWorkouts: [item],
    };
    expect(resolveTodayPrimaryTarget(schedule)).toEqual({ kind: 'day', workout: item });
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

  it('opens today workout day when scheduled without sessionId yet', () => {
    const item = workout({ planDayId: 'day-2', sessionId: null, title: 'Pierna' });
    const schedule: RoutineWeekSchedule = {
      isRestDay: false,
      mode: 'calendar',
      otherDays: [],
      today: item,
      todayWorkouts: [item],
    };
    expect(resolveTodayPrimaryTarget(schedule)).toEqual({ kind: 'day', workout: item });
  });

  it('falls back to calendar on rest days or when no calendar workouts exist', () => {
    expect(resolveTodayPrimaryTarget(null)).toEqual({ kind: 'calendar' });
    expect(resolveTodayPrimaryTarget({ days: [], mode: 'assigned' })).toEqual({ kind: 'calendar' });
    expect(
      resolveTodayPrimaryTarget({ isRestDay: true, mode: 'calendar', otherDays: [], today: null, todayWorkouts: [] }),
    ).toEqual({ kind: 'calendar' });
  });
});
