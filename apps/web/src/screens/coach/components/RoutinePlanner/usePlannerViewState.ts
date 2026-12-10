import { useCallback, useState } from 'react';

/** UI-only state of the routine planner that must survive tab/day switches. */
export type PlannerViewState = {
  activeBlockByDay: Record<string, string>;
  editMode: boolean;
  setActiveBlock: (dayId: string, blockId: string) => void;
  setEditMode: (value: boolean) => void;
};

export function usePlannerViewState(): PlannerViewState {
  const [activeBlockByDay, setActiveBlockByDay] = useState<Record<string, string>>({});
  const [editMode, setEditMode] = useState(false);
  const setActiveBlock = useCallback(
    (dayId: string, blockId: string) =>
      setActiveBlockByDay((cur) => (cur[dayId] === blockId ? cur : { ...cur, [dayId]: blockId })),
    [],
  );
  return { activeBlockByDay, editMode, setActiveBlock, setEditMode };
}
