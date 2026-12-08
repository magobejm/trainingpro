import { describe, expect, it } from 'vitest';
import { pasteBlocks } from '../RoutinePlanner.helpers';
import type { DraftDay } from '../RoutinePlanner.types';

const days = (): DraftDay[] => [
  {
    blocks: [
      { displayName: 'Squat', groupId: 'g1', id: 'a', sets: [{ reps: 5, setIndex: 0 }], type: 'strength' },
      { displayName: 'Curl', groupId: 'g1', id: 'b', sets: [], type: 'strength' },
    ],
    groups: [{ groupType: 'SUPERSET', id: 'g1', sortOrder: 0 }],
    id: 'd1',
    title: 'Día 1',
  },
  { blocks: [{ displayName: 'Bike', id: 'c', type: 'cardio' }], id: 'd2', title: 'Día 2' },
  { blocks: [], id: 'd3', title: 'Día 3' },
];

describe('pasteBlocks', () => {
  it('clones picked blocks from several days at the end of the target, in pick order, without group', () => {
    const result = pasteBlocks(
      days(),
      [
        { blockId: 'c', dayId: 'd2' },
        { blockId: 'a', dayId: 'd1' },
      ],
      'd3',
    );
    const pasted = result[2]!.blocks;
    expect(pasted.map((block) => block.displayName)).toEqual(['Bike', 'Squat']);
    expect(pasted.every((block) => block.groupId === undefined)).toBe(true);
    expect(new Set([...pasted.map((b) => b.id), 'a', 'b', 'c']).size).toBe(5);
  });

  it('copies the sets instead of sharing them and leaves the sources untouched', () => {
    const source = days();
    const result = pasteBlocks(source, [{ blockId: 'a', dayId: 'd1' }], 'd1');
    const clone = result[0]!.blocks[2]!;
    expect(clone.sets).toEqual([{ reps: 5, setIndex: 0 }]);
    expect(clone.sets).not.toBe(source[0]!.blocks[0]!.sets);
    expect(result[0]!.blocks[0]!.groupId).toBe('g1');
  });

  it('ignores unknown picks and unknown target days', () => {
    const source = days();
    expect(pasteBlocks(source, [{ blockId: 'zzz', dayId: 'd1' }], 'd3')).toBe(source);
    expect(pasteBlocks(source, [{ blockId: 'a', dayId: 'd1' }], 'nope')).toBe(source);
  });
});
