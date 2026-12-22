import {
  coachHomeDaySections,
  coachHomePendingCount,
  formatCoachChatWhen,
  formatCoachSessionDates,
  formatCoachShortDate,
  incidentQueueDetail,
  namedCoachHomeQueues,
} from '../coach-home-day';
import type { Triage } from '../../../features/coach/coach-triage-model';

const copy = (key: string, values?: Record<string, number | string>) => {
  if (key === 'reasonMood') return `Ánimo reciente ${values?.mood}/10`;
  if (key === 'reasonAdherence') return `${values?.percent} % de adherencia`;
  if (key === 'reasonInactive') return `${values?.days} días sin entrenar`;
  if (key === 'noNutrition') return 'Sin menú asignado';
  if (key === 'noRoutine') return 'Sin rutina asignada';
  if (key === 'queueMotivation') return 'Motivación';
  return key;
};

function triage(overrides: Partial<Triage> = {}): Triage {
  return {
    adherence: [],
    calls: [],
    chat: [],
    collapsed: [],
    incidents: [],
    mood: [],
    nutrition: [],
    reports: [],
    routines: [],
    wearableSignals: [],
    ...overrides,
  };
}

describe('coach home day', () => {
  it('formats an unread chat time in Spanish with a 24-hour clock', () => {
    const iso = '2026-12-14T16:39:00.000Z';
    const date = new Date(iso);
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    const formatted = formatCoachChatWhen(iso, 'es-ES');
    expect(formatted).toBe(`${date.getDate()} dic, ${hour}:${minute}`);
    expect(formatted).not.toMatch(/a\.?\s*m\.?|p\.?\s*m\.?/i);
  });

  it('keeps an invalid chat timestamp unchanged', () => {
    expect(formatCoachChatWhen('no-es-fecha', 'es-ES')).toBe('no-es-fecha');
  });

  it('keeps the full incident reason normalized to a single line without truncating', () => {
    const longReason = 'Me duele bastante la rodilla derecha al bajar en sentadilla\nsobre todo en la tercera serie.';
    expect(incidentQueueDetail('Media', longReason)).toBe(
      'Media · Me duele bastante la rodilla derecha al bajar en sentadilla sobre todo en la tercera serie.',
    );
  });

  it('shows only the severity when the incident has no reason', () => {
    expect(incidentQueueDetail('Media', '  ')).toBe('Media');
  });

  it('opens the day with sessions, unread chat and incidents, and keeps motivation and plans behind', () => {
    expect(coachHomeDaySections()).toEqual({
      primary: ['sessions', 'chat', 'incidents', 'followups'],
      behind: ['motivation', 'plan'],
    });
  });

  it('counts motivation rows in the pending total with chat, incidents, follow-ups, calls and plans', () => {
    const incidents = Array.from({ length: 4 }, (_, index) => ({
      clientId: `i${index}`,
      id: `inc-${index}`,
      name: `Incidencia ${index}`,
      severity: 'Media',
    }));
    const mood = Array.from({ length: 16 }, (_, index) => ({
      clientId: `m${index}`,
      fields: ['motivation'],
      motivation: 3,
      name: `Motivación ${index}`,
      pain: null,
      recovery: null,
      sleep: null,
    }));
    const routines = Array.from({ length: 20 }, (_, index) => ({
      clientId: `r${index}`,
      kind: 'noRoutine' as const,
      name: `Rutina ${index}`,
    }));
    const nutrition = Array.from({ length: 11 }, (_, index) => ({
      clientId: `n${index}`,
      name: `Nutrición ${index}`,
    }));
    expect(
      coachHomePendingCount(
        triage({
          incidents,
          mood,
          nutrition,
          routines,
        }),
      ),
    ).toBe(51);
    expect(
      coachHomePendingCount(
        triage({
          adherence: [{ clientId: 'a1', daysWithoutWorkout: 10, name: 'Adherencia', weekAdherence: 0.2 }],
          calls: [{ clientId: 'c1', id: 'call-1', name: 'Llamada', status: 'due', time: '10:00' }],
          chat: [{ clientId: 'h1', name: 'Chat', since: '2026-12-21T10:00:00.000Z' }],
          followups: [{ clientId: 'f1', dueDate: '2026-12-21', id: 'fu-1', name: 'Seguimiento', note: '' }],
          reports: [{ clientId: 'p1', id: 'rep-1', name: 'Informe', weekStart: '2026-09-21' }],
          wearableSignals: [{ clientId: 'w1', hrvMs: 40, name: 'Wearable', sleepMinutes: 360 }],
        }),
      ),
    ).toBe(6);
    expect(coachHomePendingCount(undefined)).toBe(0);
  });

  it('groups motivation and plan rows without mixing them into the primary queues', () => {
    const groups = namedCoachHomeQueues(
      triage({
        adherence: [{ clientId: 'c1', daysWithoutWorkout: 151, name: 'Pepito Grillo', weekAdherence: null }],
        nutrition: [{ clientId: 'c2', name: 'Cliente Dos' }],
        mood: [
          {
            clientId: 'c3',
            fields: ['motivation'],
            motivation: 3,
            name: 'Cliente Tres',
            pain: null,
            recovery: null,
            sleep: null,
          },
        ],
      }),
      copy,
    );
    expect(groups.motivation.map((row) => row.name)).toEqual(['Cliente Tres', 'Pepito Grillo']);
    expect(groups.plan.map((row) => row.detail)).toEqual(['Sin menú asignado']);
  });
});

describe('coach home dates', () => {
  it('formats a calendar day in Spanish instead of AAAA-MM-DD', () => {
    const formatted = formatCoachShortDate('2026-12-18', 'es-ES');
    expect(formatted).not.toBe('2026-12-18');
    expect(formatted).not.toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(formatted).toContain('18');
    expect(formatted.toLowerCase()).toContain('dic');
    expect(formatted).toContain('2026');
    expect(formatCoachShortDate('2026-12-18T00:00:00.000Z', 'es-ES')).toBe(formatted);
    expect(formatCoachShortDate('no-es-fecha', 'es-ES')).toBe('no-es-fecha');
  });

  it('shows motivation report weeks in Spanish instead of the ISO date', () => {
    const groups = namedCoachHomeQueues(
      triage({
        reports: [{ clientId: 'c5', id: 'rep-1', name: 'Cliente Cinco', weekStart: '2026-09-21' }],
      }),
      copy,
    );
    expect(groups.motivation).toHaveLength(1);
    expect(groups.motivation[0]?.detail).not.toBe('2026-09-21');
    expect(groups.motivation[0]?.detail).not.toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(groups.motivation[0]?.detail).toContain('21');
    expect(groups.motivation[0]?.detail.toLowerCase()).toContain('sept');
  });

  it('formats the opened session date and original date in Spanish', () => {
    const dates = formatCoachSessionDates('2026-12-18', '2026-12-22', 'es-ES');
    expect(dates.session).not.toBe('2026-12-18');
    expect(dates.session).not.toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(dates.session.toLowerCase()).toContain('dic');
    expect(dates.origin).not.toBe('2026-12-22');
    expect(dates.origin).not.toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(dates.origin?.toLowerCase()).toContain('dic');
    expect(formatCoachSessionDates('2026-12-18', null, 'es-ES').origin).toBeNull();
  });
});
