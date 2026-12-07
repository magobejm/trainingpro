import { loggedBySet } from '../../src/modules/client-routines/client-routine-view';

jest.mock('../../src/modules/plans/infra/prisma/client-routine.prisma', () => ({
  clientRoutineTemplateIds: () => [],
}));

describe('loggedBySet', () => {
  it('puts the first logged set (app index 1) on the first prescribed set (plan index 0)', () => {
    const sets = [{ setIndex: 0 }, { setIndex: 1 }, { setIndex: 2 }];
    const logs = [1, 2, 3].map((setIndex) => ({
      effortRir: null,
      effortRpe: null,
      repsDone: 10 + setIndex,
      restSecondsDone: null,
      setIndex,
      weightDoneKg: null,
    }));
    expect(loggedBySet(sets, logs).map((logged) => logged?.reps)).toEqual([11, 12, 13]);
  });

  it('leaves prescribed sets without a log empty', () => {
    const logs = [{ effortRir: null, effortRpe: null, repsDone: 8, restSecondsDone: null, setIndex: 1, weightDoneKg: null }];
    expect(loggedBySet([{ setIndex: 0 }, { setIndex: 1 }], logs).map((logged) => logged?.reps ?? null)).toEqual([8, null]);
  });
});
