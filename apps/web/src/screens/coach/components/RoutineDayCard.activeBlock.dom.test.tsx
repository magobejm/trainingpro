// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { DraftBlock, DraftDay } from '../RoutinePlanner.types';
import { useActiveBlockId } from './RoutineDayCard';
import { usePlannerViewState } from './RoutinePlanner/usePlannerViewState';

const block = (id: string, extra: Partial<DraftBlock> = {}) =>
  ({ displayName: id, id, type: 'strength', ...extra }) as DraftBlock;
const dayOf = (blocks: DraftBlock[]) => ({ blocks, id: 'day-1', title: 'D1' }) as DraftDay;

describe('useActiveBlockId', () => {
  it('focuses a newly added block once and does not jump back when editing another block', () => {
    const a = block('a');
    const b = block('b');
    const { result, rerender } = renderHook(
      (props: { day: DraftDay; last: string | null }) => useActiveBlockId(props.day, props.last),
      { initialProps: { day: dayOf([a]), last: null as string | null } },
    );
    rerender({ day: dayOf([a, b]), last: 'b' });
    expect(result.current[0]).toBe('b');

    act(() => result.current[1]('a'));
    expect(result.current[0]).toBe('a');

    // Adding a set to "a" creates a new blocks array while lastAddedBlockId is still "b".
    rerender({ day: dayOf([block('a', { setsPlanned: 4 }), b]), last: 'b' });
    expect(result.current[0]).toBe('a');
  });

  it('does not jump to the last added block when the day is remounted', () => {
    const days = dayOf([block('a'), block('b')]);
    const { result } = renderHook(() => useActiveBlockId(days, 'b'));
    expect(result.current[0]).toBe('a');
  });

  it('keeps the active block per day and the edit mode in the shared planner view state', () => {
    const days = dayOf([block('a'), block('b')]);
    const { result } = renderHook(() => {
      const view = usePlannerViewState();
      return { active: useActiveBlockId(days, null, view), view };
    });
    act(() => result.current.active[1]('b'));
    act(() => result.current.view.setEditMode(true));
    expect(result.current.active[0]).toBe('b');
    expect(result.current.view.editMode).toBe(true);
    expect(result.current.view.activeBlockByDay['day-1']).toBe('b');
  });
});
