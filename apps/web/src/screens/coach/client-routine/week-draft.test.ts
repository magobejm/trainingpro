import { describe, expect, it, vi } from 'vitest';
import type { RoutineEditorWeek } from '@trainerpro/shared';
import { applyWeekDraft, type WeekDraftApi } from './week-draft.apply';
import { dayOrderedItems } from './week-draft.mutators';
import { applyDraftOp, createWeekDraft, hasWeekDraftChanges } from './week-draft.reducer';
import { buildWeekDraftSummary } from './week-draft.summary';

function makeWeek(): RoutineEditorWeek {
  return {
    days: [
      {
        blocks: [],
        dayIndex: 0,
        editable: true,
        exercises: [
          {
            displayName: 'Sentadilla',
            durationMinutes: null,
            exerciseLibraryId: 'lib-1',
            groupId: null,
            id: 'ex-1',
            lockedFields: [],
            notes: null,
            repsRange: '8-10',
            restSeconds: null,
            sets: [
              {
                advancedTechnique: null,
                id: 'set-1',
                logged: null,
                note: null,
                reps: 8,
                restSeconds: 90,
                rir: null,
                rpe: null,
                setIndex: 0,
                weightKg: 80,
              },
            ],
            sortOrder: 0,
          },
          {
            displayName: 'Press Banca',
            durationMinutes: null,
            exerciseLibraryId: 'lib-2',
            groupId: null,
            id: 'ex-2',
            lockedFields: [],
            notes: null,
            repsRange: '6-8',
            restSeconds: null,
            sets: [
              {
                advancedTechnique: null,
                id: 'set-2',
                logged: null,
                note: null,
                reps: 6,
                restSeconds: 120,
                rir: null,
                rpe: null,
                setIndex: 0,
                weightKg: 70,
              },
            ],
            sortOrder: 1,
          },
        ],
        extra: false,
        groups: [],
        id: 'day-1',
        outcome: 'pending',
        planned: true,
        scheduledDates: ['2026-12-09'],
        title: 'Día 1',
        warmups: [],
      },
    ],
    endsOn: '2026-12-15',
    id: 'week-3',
    neats: [],
    phase: 'future',
    readOnly: false,
    startsOn: '2026-12-09',
    weekIndex: 3,
  };
}

const t = (key: string, opts?: Record<string, unknown>) => (opts ? `${key}:${JSON.stringify(opts)}` : key);

describe('week-draft reducer and summary', () => {
  it('moves items left/right immediately and cancels back to zero pending ops when restored', () => {
    let draft = createWeekDraft(makeWeek());
    expect(hasWeekDraftChanges(draft)).toBe(false);

    draft = applyDraftOp(draft, { dayId: 'day-1', ref: { id: 'ex-2', kind: 'exercise' }, toIndex: 0, type: 'moveItem' });
    expect(dayOrderedItems(draft.current.days[0]!).map((i) => i.id)).toEqual(['ex-2', 'ex-1']);
    expect(hasWeekDraftChanges(draft)).toBe(true);
    expect(draft.ops).toHaveLength(1);

    draft = applyDraftOp(draft, { dayId: 'day-1', ref: { id: 'ex-2', kind: 'exercise' }, toIndex: 1, type: 'moveItem' });
    expect(dayOrderedItems(draft.current.days[0]!).map((i) => i.id)).toEqual(['ex-1', 'ex-2']);
    expect(hasWeekDraftChanges(draft)).toBe(false);
    expect(draft.ops).toHaveLength(0);
  });

  it('coalesces repeated set and meta edits and drops reverted values', () => {
    let draft = createWeekDraft(makeWeek());
    draft = applyDraftOp(draft, {
      patch: { weightKg: 82 },
      ref: { id: 'ex-1', kind: 'exercise' },
      setId: 'set-1',
      type: 'patchSet',
    });
    draft = applyDraftOp(draft, {
      patch: { weightKg: 85 },
      ref: { id: 'ex-1', kind: 'exercise' },
      setId: 'set-1',
      type: 'patchSet',
    });
    expect(draft.ops).toHaveLength(1);
    expect(draft.current.days[0]!.exercises[0]!.sets[0]!.weightKg).toBe(85);

    const summary = buildWeekDraftSummary(draft, t);
    expect(summary).toHaveLength(1);
    expect(summary[0]).toContain('Sentadilla');
    expect(summary[0]).toContain('85');

    draft = applyDraftOp(draft, {
      patch: { weightKg: 80 },
      ref: { id: 'ex-1', kind: 'exercise' },
      setId: 'set-1',
      type: 'patchSet',
    });
    expect(hasWeekDraftChanges(draft)).toBe(false);
  });
});

describe('week-draft sequential apply', () => {
  it('maps temp ids to real server ids during sequential replay', async () => {
    const base = makeWeek();
    let draft = createWeekDraft(base);
    draft = applyDraftOp(draft, {
      dayId: 'day-1',
      displayName: 'Remo en T',
      exerciseLibraryId: 'lib-3',
      setsCount: 2,
      type: 'addExercise',
    });
    const added = draft.current.days[0]!.exercises.find((e) => e.displayName === 'Remo en T')!;
    draft = applyDraftOp(draft, {
      patch: { reps: 10, weightKg: 60 },
      ref: { id: added.id, kind: 'exercise' },
      setId: added.sets[0]!.id,
      type: 'patchSet',
    });
    draft = applyDraftOp(draft, {
      dayId: 'day-1',
      ref: { id: added.id, kind: 'exercise' },
      toIndex: 0,
      type: 'moveItem',
    });

    const afterAdd: RoutineEditorWeek = JSON.parse(JSON.stringify(base));
    afterAdd.days[0]!.exercises.push({
      displayName: 'Remo en T',
      durationMinutes: null,
      exerciseLibraryId: 'lib-3',
      groupId: null,
      id: 'real-ex-3',
      lockedFields: [],
      notes: null,
      repsRange: null,
      restSeconds: null,
      sets: [
        {
          advancedTechnique: null,
          id: 'real-set-3a',
          logged: null,
          note: null,
          reps: null,
          restSeconds: null,
          rir: null,
          rpe: null,
          setIndex: 0,
          weightKg: null,
        },
        {
          advancedTechnique: null,
          id: 'real-set-3b',
          logged: null,
          note: null,
          reps: null,
          restSeconds: null,
          rir: null,
          rpe: null,
          setIndex: 1,
          weightKg: null,
        },
      ],
      sortOrder: 2,
    });

    const calls: string[] = [];
    const api = {
      addExercise: vi.fn(async () => {
        calls.push('addExercise');
        return afterAdd;
      }),
      moveItem: vi.fn(async (input) => {
        calls.push(`moveItem:${input.ref.id}:${input.toIndex}`);
        return afterAdd;
      }),
      patchItemSet: vi.fn(async (input) => {
        calls.push(`patch:${input.ref.id}:${input.setId}:${String(input.patch.weightKg)}`);
        return afterAdd;
      }),
    } as unknown as WeekDraftApi;

    await applyWeekDraft(draft, api);
    expect(calls).toEqual(['addExercise', 'patch:real-ex-3:real-set-3a:60', 'moveItem:real-ex-3:0']);
  });
});
