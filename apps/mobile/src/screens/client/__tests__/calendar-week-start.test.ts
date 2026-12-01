import {
  buildMonthGrid,
  buildWeekDates,
  monthGridRangeFor,
  orderedWeekdayKeys,
  toDateStr,
} from '../client-calendar.helpers';

describe('calendar week start preference', () => {
  it('orders weekday keys starting on Monday or Sunday', () => {
    expect(orderedWeekdayKeys('mon')).toEqual(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);
    expect(orderedWeekdayKeys('sun')).toEqual(['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']);
  });

  it('builds month grid starting on Monday or Sunday', () => {
    const dec2026 = new Date(2026, 11, 1); // 2026-12-01 is Tuesday
    const monGrid = buildMonthGrid(dec2026, 'mon');
    const sunGrid = buildMonthGrid(dec2026, 'sun');
    expect(monGrid[0]?.dateStr).toBe('2026-11-30');
    expect(sunGrid[0]?.dateStr).toBe('2026-11-29');
    expect(monthGridRangeFor(dec2026, 'sun').from).toBe('2026-11-29');
  });

  it('builds 7-day week strip starting on Monday or Sunday', () => {
    const wed = new Date(2026, 11, 2); // Wednesday Dec 2, 2026
    const monWeek = buildWeekDates(wed, 'mon').map(toDateStr);
    const sunWeek = buildWeekDates(wed, 'sun').map(toDateStr);
    expect(monWeek[0]).toBe('2026-11-30');
    expect(monWeek[6]).toBe('2026-12-06');
    expect(sunWeek[0]).toBe('2026-11-29');
    expect(sunWeek[6]).toBe('2026-12-05');
  });
});
