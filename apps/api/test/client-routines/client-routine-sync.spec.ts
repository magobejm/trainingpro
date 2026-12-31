import { weekIndexesForPlan, weekIndexesToSync } from '../../src/modules/plans/infra/prisma/client-routine-sync';

describe('weekIndexesForPlan', () => {
  it('includes a gap week between the first and last week of the plan', () => {
    expect(weekIndexesForPlan({ current: 7, existing: [0, 2, 3, 4, 5, 6, 7, 8], wanted: [0, 2, 3, 4, 5, 6, 7, 8] })).toEqual(
      [0, 1, 2, 3, 4, 5, 6, 7, 8],
    );
  });
});

describe('weekIndexesToSync', () => {
  it('copies the current microcycle before older ones and leaves the rest pending', () => {
    const batch = weekIndexesToSync({
      current: 12,
      existing: [1],
      maxNewWeeks: 1,
      wanted: [0, 1, 4, 12, 13],
    });
    expect(batch.create).toEqual([12]);
    expect(batch.pendingWeeks).toBe(3);
  });

  it('copies every missing microcycle when the request does not set a limit', () => {
    const batch = weekIndexesToSync({ current: 2, existing: [], wanted: [0, 2] });
    expect(batch.create).toEqual([2, 0]);
    expect(batch.pendingWeeks).toBe(0);
  });
});
