import {
  calendarDateKey,
  countAdherence,
  expectedMealsOnDate,
  type MealLogStatus,
} from '../client-plan/nutrition-adherence';

describe('countAdherence', () => {
  it('counts done meals against the planned meals and keeps the other statuses apart', () => {
    const summary = countAdherence(4, ['DONE', 'DONE', 'CHANGED', 'SKIPPED'] as MealLogStatus[]);
    expect(summary).toEqual({ changed: 1, done: 2, expected: 4, percent: 75, skipped: 1 });
  });

  it('has no percent when nothing was planned', () => {
    expect(countAdherence(0, []).percent).toBeNull();
  });

  it('does not count meals on days before the plan was assigned', () => {
    const assigned = new Date(Date.UTC(2026, 9, 23, 9, 0, 0));
    expect(expectedMealsOnDate(assigned, '2026-10-22', 4)).toBe(0);
    expect(expectedMealsOnDate(assigned, '2026-10-23', 4)).toBe(4);
  });

  it('derives calendarDateKey in UTC across midnight boundaries', () => {
    expect(calendarDateKey(new Date('2026-10-23T00:30:00.000Z'))).toBe('2026-10-23');
    expect(calendarDateKey(new Date('2026-10-23T23:30:00.000Z'))).toBe('2026-10-23');
    expect(expectedMealsOnDate(new Date('2026-10-23T23:30:00.000Z'), '2026-10-23', 4)).toBe(4);
    expect(expectedMealsOnDate(new Date('2026-10-24T00:30:00.000Z'), '2026-10-23', 4)).toBe(0);
  });
});
