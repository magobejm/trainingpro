import { coachWorkspaceLocale } from '../../../i18n/coach-workspace.locale';
import {
  coachCalendarRange,
  coachWeekDays,
  filterCoachCalendarEvents,
  formatCoachPeriodHeading,
  groupCoachCalendarEventsByDay,
} from '../coach-calendar';

describe('coach calendar range, period listing, and filter copy (#157)', () => {
  it('computes Monday-Sunday week days even across month/year boundaries', () => {
    expect(coachWeekDays('2026-12-31')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });

  it('returns week and full-month list bounds alongside calendar grid bounds', () => {
    const week = coachCalendarRange('2026-12-14', 'week');
    expect(week.days).toHaveLength(7);
    expect(week.dateFrom).toBe('2026-12-14');
    expect(week.dateTo).toBe('2026-12-20');
    expect(week.listFrom).toBe('2026-12-14');
    expect(week.listTo).toBe('2026-12-20');

    const month = coachCalendarRange('2026-12-14', 'month');
    expect(month.days).toHaveLength(42);
    expect(month.dateFrom).toBe('2026-11-30');
    expect(month.dateTo).toBe('2027-01-10');
    expect(month.listFrom).toBe('2026-12-01');
    expect(month.listTo).toBe('2026-12-31');
  });

  it('lists all sessions in the month or week when no specific day is pinned', () => {
    const events = [
      { id: 'pad-prev', date: '2026-11-30T10:00:00.000Z', time: '10:00' },
      { id: 'dec-20', date: '2026-12-20T09:00:00.000Z', time: '09:00' },
      { id: 'dec-10-b', date: '2026-12-10T18:00:00.000Z', time: '18:00' },
      { id: 'dec-10-a', date: '2026-12-10T08:00:00.000Z', time: '08:00' },
      { id: 'dec-03', date: '2026-12-03T11:00:00.000Z', time: null },
      { id: 'pad-next', date: '2027-01-02T12:00:00.000Z', time: '12:00' },
    ];

    const monthRange = coachCalendarRange('2026-12-14', 'month');
    const visibleMonth = filterCoachCalendarEvents(events, {
      listFrom: monthRange.listFrom,
      listTo: monthRange.listTo,
      selectedDay: null,
    });
    expect(visibleMonth.map((e) => e.id)).toEqual(['dec-03', 'dec-10-a', 'dec-10-b', 'dec-20']);

    const grouped = groupCoachCalendarEventsByDay(visibleMonth);
    expect(grouped.map((g) => [g.date, g.events.map((e) => e.id)])).toEqual([
      ['2026-12-03', ['dec-03']],
      ['2026-12-10', ['dec-10-a', 'dec-10-b']],
      ['2026-12-20', ['dec-20']],
    ]);

    const onlyDec10 = filterCoachCalendarEvents(events, {
      listFrom: monthRange.listFrom,
      listTo: monthRange.listTo,
      selectedDay: '2026-12-10',
    });
    expect(onlyDec10.map((e) => e.id)).toEqual(['dec-10-a', 'dec-10-b']);

    const emptyMonth = filterCoachCalendarEvents([], {
      listFrom: monthRange.listFrom,
      listTo: monthRange.listTo,
      selectedDay: null,
    });
    expect(emptyMonth).toEqual([]);
  });

  it('formats unambiguous period headings and client-filter labels', () => {
    expect(formatCoachPeriodHeading('2026-12-14', 'week', 'es')).toContain('14');
    expect(formatCoachPeriodHeading('2026-12-14', 'week', 'es')).toContain('20');
    expect(formatCoachPeriodHeading('2026-12-14', 'month', 'es')).toContain('2026');

    const es = coachWorkspaceLocale('es');
    const en = coachWorkspaceLocale('en');
    expect(es['coachWorkspace.allClients']).toBe('Todos los clientes');
    expect(en['coachWorkspace.allClients']).toBe('All clients');
    expect(es['coachWorkspace.unassignedClient']).toBe('Sin asignar');
    expect(en['coachWorkspace.unassignedClient']).toBe('Unassigned');
  });
});
