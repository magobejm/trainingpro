import { NotFoundException } from '@nestjs/common';
import type { ClientRoutine, ClientRoutineWeek } from '@prisma/client';
import { assertItemInWeek, pasteItems } from '../../src/modules/client-routines/client-routine-items';

jest.mock('../../src/modules/client-routines/client-routine-view', () => ({ buildWeek: jest.fn() }));
jest.mock('../../src/modules/plans/infra/prisma/client-routine.prisma', () => ({ todayKey: () => '2026-01-01' }));
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { buildWeek } = require('../../src/modules/client-routines/client-routine-view') as { buildWeek: jest.Mock };

const week = (weekIndex: number) => ({ id: `w${weekIndex}`, templateId: `t${weekIndex}`, weekIndex }) as ClientRoutineWeek;
const routine = { weeks: [week(1), week(2)] } as unknown as ClientRoutine & { weeks: ClientRoutineWeek[] };

/** Day 0 holds Squat, day 1 holds Curl (already grouped); the target is day 2. */
function view(targetEditableByWeek: Record<string, boolean>, originEditable = false) {
  buildWeek.mockImplementation(async (_p: unknown, _r: unknown, row: ClientRoutineWeek) => ({
    days: [
      {
        blocks: [],
        dayIndex: 0,
        editable: originEditable,
        exercises: [{ displayName: 'Squat', id: `squat-${row.id}`, sortOrder: 0 }],
        id: `d0-${row.id}`,
      },
      {
        blocks: [{ displayName: 'Bike', id: `bike-${row.id}`, kind: 'cardio', sortOrder: 1 }],
        dayIndex: 1,
        editable: true,
        exercises: [{ displayName: 'Curl', id: `curl-${row.id}`, sortOrder: 0 }],
        id: `d1-${row.id}`,
      },
      {
        blocks: [],
        dayIndex: 2,
        editable: targetEditableByWeek[row.id],
        exercises: [{ displayName: 'Press', id: `press-${row.id}`, sortOrder: 4 }],
        id: `d2-${row.id}`,
      },
    ],
  }));
}

function prismaMock() {
  const sources: Record<string, Record<string, unknown>> = {
    'squat-w1': {
      day: { dayIndex: 0 },
      displayName: 'Squat',
      groupId: 'g1',
      id: 'squat-w1',
      sets: [{ id: 's1', reps: 5, setIndex: 0 }],
      sortOrder: 0,
    },
    'bike-w1': { day: { dayIndex: 1 }, displayName: 'Bike', groupId: null, id: 'bike-w1', sets: [], sortOrder: 1 },
  };
  const make = () => ({
    create: jest.fn(),
    findFirst: jest.fn(),
    findUniqueOrThrow: jest.fn(async ({ where }: { where: { id: string } }) => sources[where.id]),
  });
  return { planCardioBlock: make(), planStrengthExercise: make() } as never as Record<string, ReturnType<typeof make>>;
}

describe('pasting items into a day', () => {
  beforeEach(() => jest.clearAllMocks());

  it('appends copies without group at the end of the target day, in order, even from a closed day', async () => {
    view({ w1: true, w2: false });
    const prisma = prismaMock();
    await pasteItems(prisma as never, routine, week(1), 2, [
      { id: 'squat-w1', kind: 'exercise' },
      { id: 'bike-w1', kind: 'cardio' },
    ]);
    const strength = prisma.planStrengthExercise!.create.mock.calls;
    expect(strength).toHaveLength(1);
    expect(strength[0]![0].data).toMatchObject({ dayId: 'd2-w1', displayName: 'Squat', sortOrder: 5 });
    expect(strength[0]![0].data.groupId).toBeUndefined();
    expect(strength[0]![0].data.sets.create).toEqual([{ reps: 5, setIndex: 0 }]);
    const cardio = prisma.planCardioBlock!.create.mock.calls;
    expect(cardio).toHaveLength(1);
    expect(cardio[0]![0].data).toMatchObject({ dayId: 'd2-w1', displayName: 'Bike' });
  });

  it('repeats the paste on later weeks whose target day is still editable', async () => {
    view({ w1: true, w2: true }, true);
    const prisma = prismaMock();
    await pasteItems(prisma as never, routine, week(1), 2, [{ id: 'squat-w1', kind: 'exercise' }]);
    const dayIds = prisma.planStrengthExercise!.create.mock.calls.map(([arg]) => arg.data.dayId);
    expect(dayIds).toEqual(['d2-w1', 'd2-w2']);
  });

  it('pastes on later weeks even when the source has no matching copy there', async () => {
    view({ w1: true, w2: true }, true);
    const prisma = prismaMock();
    const original = buildWeek.getMockImplementation()!;
    buildWeek.mockImplementation(async (p: unknown, r: unknown, row: ClientRoutineWeek) => {
      const result = await original(p, r, row);
      if (row.id === 'w2') result.days[0].exercises = [{ displayName: 'Other', id: 'other-w2', sortOrder: 9 }];
      return result;
    });
    await pasteItems(prisma as never, routine, week(1), 2, [{ id: 'squat-w1', kind: 'exercise' }]);
    const dayIds = prisma.planStrengthExercise!.create.mock.calls.map(([arg]) => arg.data.dayId);
    expect(dayIds).toEqual(['d2-w1', 'd2-w2']);
  });

  it('rejects items that are not part of the week', async () => {
    const prisma = { planStrengthExercise: { findFirst: jest.fn(async () => null) } } as never;
    await expect(assertItemInWeek(prisma, week(1), 'exercise', 'other')).rejects.toBeInstanceOf(NotFoundException);
  });
});
