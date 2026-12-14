import type { ClientRoutine, ClientRoutineExercise } from '../../../data/hooks/useClientRoutineQuery';
import { clientRoutinePdfHtml } from '../client-routine-pdf';

const t = (key: string, options?: Record<string, unknown>) => (options?.date ? `${key}:${options.date}` : key);

describe('clientRoutinePdfHtml', () => {
  it('escapes coach text and includes the title, date, days, sets, groups and NEAT', () => {
    const html = clientRoutinePdfHtml(routine(), t, '2026-12-14');

    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('Día &amp; A');
    expect(html.match(/mobile\.client\.routinePdf\.superset/g)).toHaveLength(1);
    expect(html).toContain('Nota &lt;b&gt;');
    expect(html).toContain('Sentadilla &lt;img&gt;');
    expect(html).toContain('mobile.client.routinePdf.generatedOn:2026-12-14');
    expect(html.indexOf('Día &amp; A')).toBeLessThan(html.indexOf('Día B'));
    expect(html).toContain('mobile.client.routinePdf.superset');
    expect(html).toContain('mobile.client.routinePdf.warmup');
    expect(html).toContain('Movilidad &amp;');
    expect(html).toContain('8-12');
    expect(html).toContain('>80<');
    expect(html).toContain('NEAT &lt;x&gt;');
    expect(html).toContain('Camina &amp; sube');
  });

  it('omits the NEAT section when the routine has none', () => {
    const source = routine();
    source.neats = [];
    const html = clientRoutinePdfHtml(source, t, '2026-12-14');
    expect(html).not.toContain('mobile.client.routinePdf.neat');
  });
});

function routine(): ClientRoutine {
  return {
    expectedCompletionDays: null,
    id: 'routine-1',
    name: '<script>alert(1)</script>',
    neats: [{ description: 'Camina & sube', id: 'neat-1', title: 'NEAT <x>' }],
    objectives: [],
    planDays: [
      {
        dayIndex: 2,
        exercises: [],
        id: 'day-b',
        notes: null,
        title: 'Día B',
      },
      {
        dayIndex: 1,
        exercises: [exercise('ex-1', 1, 'g-1', 'SUPERSET'), exercise('ex-2', 2, 'g-1', 'SUPERSET')],
        id: 'day-a',
        notes: 'Nota <b>',
        title: 'Día & A',
        warmups: [
          {
            description: null,
            exercises: [exercise('warm-1', 1, null, null, 'Movilidad &')],
            id: 'warm-1',
            name: 'Calentamiento',
          },
        ],
      },
    ],
  };
}

function exercise(
  id: string,
  sortOrder: number,
  groupId: null | string,
  groupType: ClientRoutineExercise['groupType'],
  displayName = 'Sentadilla <img>',
): ClientRoutineExercise {
  return {
    coachInstructions: null,
    displayName,
    mediaUrl: null,
    youtubeUrl: null,
    groupId,
    groupType,
    id,
    notes: null,
    repsMax: 12,
    repsMin: 8,
    restSeconds: null,
    sets: [
      {
        advancedTechnique: null,
        note: null,
        reps: 8,
        setIndex: 0,
        weightKg: 80,
      },
    ],
    setsPlanned: 1,
    sortOrder,
    targetRir: null,
    targetRpe: null,
    type: 'strength',
  };
}
