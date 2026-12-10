import { useState } from 'react';
import type { DraftState } from './RoutinePlanner.types';
import { createEmptyDraft } from './RoutinePlanner.helpers';
import { useDayManagement } from './components/RoutinePlanner/useDayManagement';
import { useBlockManagement } from './components/RoutinePlanner/useBlockManagement';
import { useBlockMovement } from './components/RoutinePlanner/useBlockMovement';
import { usePlannerViewState } from './components/RoutinePlanner/usePlannerViewState';

type Options = {
  dayPrefixKey?: string;
};

export function useRoutinePlannerDraft(t: (k: string) => string, options?: Options) {
  const dayPrefixKey = options?.dayPrefixKey ?? 'coach.routine.dayPrefix';
  const [draft, setDraft] = useState<DraftState>(() => createEmptyDraft(t, dayPrefixKey));
  const [activeDayIdx, setActiveDayIdx] = useState(0);

  const dayMgmt = useDayManagement(setDraft, setActiveDayIdx, t, dayPrefixKey);
  const blockMgmt = useBlockManagement(setDraft);
  const blockMove = useBlockMovement(setDraft, setActiveDayIdx);
  const view = usePlannerViewState();

  const addDay = () => {
    setActiveDayIdx(draft.days.length);
    dayMgmt.addDay();
  };
  const moveDay = (fromIdx: number, dir: -1 | 1) => {
    dayMgmt.moveDay(fromIdx, dir);
    const toIdx = fromIdx + dir;
    if (toIdx >= 0 && toIdx < draft.days.length) setActiveDayIdx(toIdx);
  };

  return {
    draft,
    setDraft,
    activeDayIdx: Math.min(activeDayIdx, Math.max(0, draft.days.length - 1)),
    setActiveDayIdx,
    ...dayMgmt,
    addDay,
    moveDay,
    ...blockMgmt,
    ...blockMove,
    view,
  };
}
