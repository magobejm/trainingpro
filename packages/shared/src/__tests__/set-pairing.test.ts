import { pairPlannedSets, plannedSetForNumber } from '../set-pairing';

type Log = { intervalIndex?: number; setIndex?: number; value: string };
const read = (log: Log) => log.setIndex ?? log.intervalIndex;

describe('pairPlannedSets', () => {
  it('pairs a plan from 0 with logs from 1', () => {
    const rows = pairPlannedSets(
      [{ setIndex: 0 }, { setIndex: 1 }, { setIndex: 2 }],
      [
        { setIndex: 1, value: 'a' },
        { setIndex: 2, value: 'b' },
        { setIndex: 3, value: 'c' },
      ],
      read,
    );
    expect(rows.map((row) => [row.number, row.logged?.value])).toEqual([
      [1, 'a'],
      [2, 'b'],
      [3, 'c'],
    ]);
    expect(rows.every((row) => row.planned)).toBe(true);
  });

  it('pairs a plan from 1 with logs from 1', () => {
    const rows = pairPlannedSets([{ setIndex: 1 }, { setIndex: 2 }], [{ setIndex: 1, value: 'a' }], read);
    expect(rows.map((row) => [row.number, row.logged?.value ?? null])).toEqual([
      [1, 'a'],
      [2, null],
    ]);
  });

  it('keeps a log without plan as an extra row', () => {
    const rows = pairPlannedSets(
      [{ setIndex: 0 }],
      [
        { setIndex: 1, value: 'a' },
        { setIndex: 2, value: 'b' },
      ],
      read,
    );
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({ number: 2, planned: null });
  });

  it('shows a planned set without log', () => {
    const rows = pairPlannedSets([{ setIndex: 0 }, { setIndex: 1 }], [], read);
    expect(rows.map((row) => row.logged)).toEqual([null, null]);
  });

  it('reads cardio intervals', () => {
    const rows = pairPlannedSets([{ setIndex: 0 }], [{ intervalIndex: 1, value: 'a' }], read);
    expect(rows[0]?.logged?.value).toBe('a');
  });

  it('keeps a zero based log set aligned', () => {
    const rows = pairPlannedSets([{ setIndex: 0 }, { setIndex: 1 }], [{ setIndex: 0, value: 'a' }], read);
    expect(rows[0]?.logged?.value).toBe('a');
    expect(rows[1]?.logged).toBeNull();
  });
});

describe('plannedSetForNumber', () => {
  it('maps the logged number to the plan position', () => {
    const plan = [{ setIndex: 1 }, { setIndex: 0 }];
    expect(plannedSetForNumber(plan, 1)).toEqual({ setIndex: 0 });
    expect(plannedSetForNumber(plan, 3)).toBeNull();
  });
});
