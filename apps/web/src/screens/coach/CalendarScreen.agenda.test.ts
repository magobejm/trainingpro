import { describe, expect, it } from 'vitest';
import { groupAgendaDays } from './CalendarScreen.agenda';
import type { CalendarEventData } from './calendar-screen.types';

function event(id: string, date: string, time: string | null, clientName?: string): CalendarEventData {
  return {
    clientId: clientName ? 'c1' : null,
    clientName,
    color: null,
    content: null,
    coachMembershipId: 'm',
    createdAt: new Date(date),
    date: new Date(date),
    id,
    planDayId: null,
    time,
    title: id,
    type: 'note',
    updatedAt: new Date(date),
  };
}

describe('groupAgendaDays', () => {
  it('groups by day, sorts days and orders events by time with all-day last', () => {
    const days = groupAgendaDays([
      event('b', '2026-12-12T00:00:00Z', null, 'Ana'),
      event('a', '2026-12-11T00:00:00Z', '10:00'),
      event('c', '2026-12-12T00:00:00Z', '08:00', 'Luis'),
    ]);
    expect(days.map((day) => day.dateStr)).toEqual(['2026-12-11', '2026-12-12']);
    expect(days[1]?.events.map((item) => item.id)).toEqual(['c', 'b']);
  });
});
