import type { CoachCalendarEvent } from '../../../features/coach/CoachCalendarScreen';
import { formatCoachDay } from '../../../features/coach/coach-calendar';
import { buildTodaySessions, formatCoachLongDate, resolveCoachNextAction } from '../coach-home.helpers';

function eventOf(overrides: Partial<CoachCalendarEvent> = {}): CoachCalendarEvent {
  return {
    clientId: 'c1',
    content: null,
    date: '2026-12-11',
    id: 'ev-1',
    planDayTitle: 'Torso A',
    sessionId: 's1',
    time: '10:00',
    title: null,
    type: 'workout',
    ...overrides,
  };
}

describe('coach-home helpers', () => {
  it('formats long date in words including month instead of DD/MM/YYYY', () => {
    const es = formatCoachLongDate(new Date(2026, 11, 11), 'es-ES').toLowerCase();
    expect(es).toContain('viernes');
    expect(es).toContain('11');
    expect(es).toContain('diciembre');
    expect(es).not.toContain('11/12/2026');

    const dayFormatted = formatCoachDay('2026-12-11');
    expect(dayFormatted).not.toMatch(/^\d{1,2}\/\d{1,2}\/\d{4}$/);
  });

  it('builds a sorted list of today workout sessions with client names and statuses', () => {
    const events: CoachCalendarEvent[] = [
      eventOf({ clientId: 'c2', id: 'ev-2', outcome: 'done', planDayTitle: 'rutina_1', sessionId: 's2', time: '18:00' }),
      eventOf({ clientId: 'c1', id: 'ev-1', outcome: 'pending', planDayTitle: 'Día 1', sessionId: 's1', time: '09:00' }),
      eventOf({ clientId: 'c1', id: 'ev-3', planDayTitle: undefined, sessionId: undefined, title: 'Llamada', type: 'call' }),
    ];
    const clients = [
      { firstName: 'Ana', id: 'c1', lastName: 'Pérez' },
      { firstName: 'Luis', id: 'c2', lastName: 'Gómez' },
    ];
    const { otherEvents, sessions } = buildTodaySessions(events, clients);

    expect(sessions.map((s) => ({ clientName: s.clientName, outcome: s.outcome, title: s.title }))).toEqual([
      { clientName: 'Ana Pérez', outcome: 'pending', title: 'Día 1' },
      { clientName: 'Luis Gómez', outcome: 'done', title: 'Rutina 1' },
    ]);
    expect(otherEvents).toHaveLength(1);
    expect(otherEvents[0]?.id).toBe('ev-3');
  });

  it('picks a single highest-priority next action', () => {
    const s = buildTodaySessions([eventOf({ clientName: 'Ana', outcome: 'in_progress', sessionId: 's1' })], []).sessions;
    expect(resolveCoachNextAction({ clientsCount: 3, openIncidents: 2, sessions: s })).toEqual({
      count: 2,
      kind: 'incidents',
    });
    expect(resolveCoachNextAction({ clientsCount: 3, openIncidents: 0, sessions: s })).toEqual({
      clientName: 'Ana',
      kind: 'session',
      sessionId: 's1',
    });
    expect(resolveCoachNextAction({ clientsCount: 0, openIncidents: 0, sessions: [] })).toEqual({ kind: 'create-client' });
    expect(resolveCoachNextAction({ clientsCount: 3, openIncidents: 0, sessions: [] })).toEqual({ kind: 'calendar' });
  });
});
