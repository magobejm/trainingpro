import { it, expect } from 'vitest';
import { workoutStatusLines } from './calendar-workout-label';
import type { CalendarEventData } from './calendar-screen.types';
const event = (row: Partial<Omit<CalendarEventData, 'date'>> & { date?: string | Date }) =>
  ({ type: 'workout', date: '2026-10-19', outcome: 'pending', ...row }) as CalendarEventData;
it('keeps overdue pending distinct from skipped', () => {
  expect(workoutStatusLines(event({}), (key) => key, 'es', '2026-10-20')).toEqual([
    'training.outcome.pending',
    'training.overdue',
  ]);
  expect(workoutStatusLines(event({ outcome: 'skipped' }), (key) => key, 'es', '2026-10-20')).toEqual([
    'coach.calendar.workout.skipped',
  ]);
});
it('keeps the original date marker for an incomplete moved workout', () => {
  expect(
    workoutStatusLines(event({ outcome: 'incomplete', originDate: '2026-10-18' }), (key) => key, 'es', '2026-10-20'),
  ).toHaveLength(2);
});
it('keeps late, early, incomplete and overdue labels distinct', () => {
  const t = (key: string, options?: Record<string, unknown>) => (options?.day ? `${key}:${String(options.day)}` : key);
  expect(
    workoutStatusLines(event({ date: '2026-10-22', outcome: 'done', originDate: '2026-10-20' }), t, 'es', '2026-10-23'),
  ).toEqual(['coach.calendar.workout.done', 'coach.calendar.workout.late:martes']);
  expect(
    workoutStatusLines(event({ date: '2026-10-20', outcome: 'done', originDate: '2026-10-21' }), t, 'es', '2026-10-23'),
  ).toEqual(['coach.calendar.workout.done', 'coach.calendar.workout.early:miércoles']);
  expect(workoutStatusLines(event({ outcome: 'incomplete' }), t, 'es', '2026-10-20')).toEqual([
    'coach.calendar.workout.incomplete',
  ]);
});
it('does not mark a pending workout on its own day as overdue', () => {
  expect(workoutStatusLines(event({ date: '2026-10-20' }), (key) => key, 'es', '2026-10-20')).toEqual([
    'training.outcome.pending',
  ]);
});
