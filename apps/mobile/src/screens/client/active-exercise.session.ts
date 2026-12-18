import { useCallback, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { EnqueueResult } from '../../data/hooks/useSessionDraft';
import type { SessionItem } from '../../data/hooks/useTodaySession';
import { useUnitPreferences } from '../../store/client-preferences.store';
import { showError, showToast } from '../../shell/client/feedback';
import type { LogPayload, SetRowState } from './active-exercise.helpers';
import { exerciseSetsCovered } from './session-completion.utils';
import {
  dirtySetIndexes,
  nextFailedSets,
  persistOneSet,
  saveErrorKey,
  saveNoticeKey,
  type SaveOutcome,
} from './active-exercise.save';

type SendSet = (body: LogPayload) => Promise<EnqueueResult | 'missing' | void> | void;

export function useActiveSetSave(item: SessionItem, drafts: Record<number, SetRowState>, setCount: number, send: SendSet) {
  const { t } = useTranslation();
  const units = useUnitPreferences();
  const inFlight = useRef(new Set<number>());
  const draftsRef = useRef(drafts);
  const restRef = useRef<Record<number, number>>({});
  const sendRef = useRef(send);
  const finishingRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [savingSet, setSavingSet] = useState<number | null>(null);
  const [failedSets, setFailedSets] = useState<ReadonlySet<number>>(() => new Set());
  draftsRef.current = drafts;
  sendRef.current = send;

  const run = useCallback(
    async (indexes: number[]) => {
      setBusy(true);
      const outcomes: SaveOutcome[] = [];
      try {
        for (const setIndex of indexes) {
          setSavingSet(setIndex);
          const outcome = await persistOneSet(
            inFlight.current,
            item,
            setIndex,
            draftsRef.current[setIndex],
            restRef.current[setIndex],
            (body) => sendRef.current(body),
            units,
          );
          outcomes.push(outcome);
          setFailedSets((current) => nextFailedSets(current, setIndex, outcome));
          if (outcome === 'failed') break;
        }
      } finally {
        setSavingSet(null);
        setBusy(false);
      }
      const errorKey = outcomes.map(saveErrorKey).find((key) => key != null);
      if (errorKey) showError(t(errorKey));
      announceSave(outcomes, t);
      return outcomes;
    },
    [item, t, units],
  );

  const finishExercise = useCallback(
    async (onDone: (complete: boolean) => void) => {
      if (finishingRef.current) return;
      finishingRef.current = true;
      setFinishing(true);
      try {
        const indexes = dirtySetIndexes(item, draftsRef.current, setCount, restRef.current, units);
        const outcomes = await run(indexes);
        if (outcomes.includes('failed')) return;
        const saved = indexes.filter((_, index) => outcomes[index] === 'synced' || outcomes[index] === 'pending');
        onDone(exerciseSetsCovered(item, saved));
      } finally {
        finishingRef.current = false;
        setFinishing(false);
      }
    },
    [item, run, setCount, units],
  );

  const rememberRest = (setIndex: number, seconds: number) => {
    restRef.current = { ...restRef.current, [setIndex]: seconds };
  };

  return { busy, failedSets, finishExercise, finishing, rememberRest, restSeconds: restRef, run, savingSet };
}

function announceSave(outcomes: SaveOutcome[], t: (key: string) => string): void {
  const key = saveNoticeKey(outcomes);
  if (!key) return;
  const message = t(key);
  showToast(message);
  AccessibilityInfo.announceForAccessibility?.(message);
}
