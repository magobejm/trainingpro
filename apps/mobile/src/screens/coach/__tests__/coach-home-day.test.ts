import { coachHomeDaySections, formatCoachChatWhen, incidentQueueDetail, namedCoachHomeQueues } from '../coach-home-day';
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

  it('puts the incident reason next to the severity', () => {
    expect(incidentQueueDetail('Media', 'Me duele la rodilla al bajar')).toBe('Media · Me duele la rodilla al bajar');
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
