import type { SessionItem } from '@trainerpro/shared';
import type { ClientRoutineDay, ClientRoutineExercise } from '../../../data/hooks/useClientRoutineQuery';
import { clientRoutinePdfHtml, sessionToRoutineDay } from '../client-routine-pdf';

const t = (key: string, options?: Record<string, unknown>) => (options?.date ? `${key}:${options.date}` : key);

describe('clientRoutinePdfHtml', () => {
  it('escapes coach text and exports only the selected session title, date, notes, warmups and sets', () => {
    const html = clientRoutinePdfHtml(dayA(), t, '2026-12-14');

    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('Día &amp; A &lt;script&gt;');
    expect(html.match(/mobile\.client\.routinePdf\.superset/g)).toHaveLength(1);
    expect(html).toContain('Nota &lt;b&gt;');
    expect(html).toContain('Sentadilla &lt;img&gt;');
    expect(html).toContain('mobile.client.routinePdf.generatedOn:2026-12-14');
    expect(html).toContain('mobile.client.routinePdf.superset');
    expect(html).toContain('mobile.client.routinePdf.warmup');
    expect(html).toContain('Movilidad &amp;');
    expect(html).toContain('8-12');
    expect(html).toContain('>80<');
    expect(html).not.toContain('mobile.client.routinePdf.neat');
    expect(html).not.toContain('Día B');
  });

  it('handles a session without notes, warmups, or prescribed sets', () => {
    const emptyDay: ClientRoutineDay = {
      dayIndex: 2,
      exercises: [{ ...exercise('ex-empty', 1, null, null, 'Plancha'), repsMax: null, repsMin: null, sets: [] }],
      id: 'day-b',
      notes: null,
      title: 'Día B',
    };
    const html = clientRoutinePdfHtml(emptyDay, t, '2026-12-14');

    expect(html).toContain('<h1>Día B</h1>');
    expect(html).toContain('mobile.client.routinePdf.noSets');
    expect(html).not.toContain('mobile.client.routinePdf.warmup');
    expect(html).not.toContain('mobile.client.routinePdf.neat');
  });
});

describe('sessionToRoutineDay', () => {
  it('maps active session items and warmups cleanly for session PDF export', () => {
    const items: SessionItem[] = [
      {
        coachInstructions: 'Controlar bajada',
        completionOrder: null,
        displayName: 'Press banca',
        groupId: 'grp-1',
        groupType: 'CIRCUIT',
        id: 'item-1',
        lockedFields: [],
        logs: [],
        notes: 'Banco plano',
        plannedSets: [{ advancedTechnique: null, note: null, reps: 10, setIndex: 0, weightKg: 60 }],
        repsMax: 12,
        repsMin: 8,
        restSeconds: 90,
        setsPlanned: 3,
        sortOrder: 1,
        sourceExerciseId: null,
        targetRir: 2,
        targetRpe: null,
        type: 'strength',
        weightRangeMaxKg: null,
        weightRangeMinKg: null,
        youtubeUrl: null,
      },
    ];
    const mapped = sessionToRoutineDay({
      dayTitle: 'Sesión Torso',
      exercises: items,
      id: 'sess-1',
      warmups: [
        {
          description: 'Activar hombros',
          exercises: [exercise('w-1', 1, null, null, 'Rotadores')],
          id: 'warm-1',
          name: 'Hombros',
        },
      ],
    });
    const html = clientRoutinePdfHtml(mapped, t, '2026-12-17');

    expect(html).toContain('<h1>Sesión Torso</h1>');
    expect(html).toContain('mobile.client.routinePdf.circuit');
    expect(html).toContain('Press banca');
    expect(html).toContain('Activar hombros');
    expect(html).toContain('>60<');
  });
});

function dayA(): ClientRoutineDay {
  return {
    dayIndex: 1,
    exercises: [exercise('ex-1', 1, 'g-1', 'SUPERSET'), exercise('ex-2', 2, 'g-1', 'SUPERSET')],
    id: 'day-a',
    notes: 'Nota <b>',
    title: 'Día & A <script>',
    warmups: [
      {
        description: null,
        exercises: [exercise('warm-1', 1, null, null, 'Movilidad &')],
        id: 'warm-1',
        name: 'Calentamiento',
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
