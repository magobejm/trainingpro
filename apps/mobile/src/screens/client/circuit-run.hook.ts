import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { showToast } from '../../shell/client/feedback';
import { useUnitPreferences } from '../../store/client-preferences.store';
import { useRestPreferencesStore } from '../../store/rest-preferences.store';
import type { SessionItem } from '../../data/hooks/useTodaySession';
import { getRestSeconds, setWasLogged, type SetRowState } from './active-exercise.helpers';
import { loggedDraft, persistOneSet } from './active-exercise.save';
import { sendLoggedSet, type LogHandlers } from './ActiveExerciseScreen';
import {
  buildRounds,
  findOpenStep,
  isRoundResolved,
  loggedResolver,
  type RunRound,
  type RunStep,
  type StepResolver,
} from './circuit-rounds';
import { targetDraft } from './set-copy';

export type CircuitRunHandlers = LogHandlers & {
  onStartRest: (setKey: string, seconds: number) => void;
};

export type CircuitReviewMode = { kind: 'final' } | { kind: 'round'; round: number } | null;

export function useCircuitRun(group: SessionItem[], handlers: CircuitRunHandlers, onComplete: () => void) {
  const { t } = useTranslation();
  const units = useUnitPreferences();
  const defaultRest = useRestPreferencesStore((state) => state.defaultRestSeconds);
  const rounds = useMemo(() => buildRounds(group), [group]);
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(() => new Set());
  const [done, setDone] = useState<ReadonlySet<string>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<CircuitReviewMode>(() =>
    findOpenStep(rounds, loggedResolver()) === null ? { kind: 'final' } : null,
  );
  const resolved: StepResolver = (step) =>
    setWasLogged(step.item, step.setIndex) || done.has(step.key) || skipped.has(step.key);
  const open = findOpenStep(rounds, resolved);

  const send = (body: Parameters<typeof sendLoggedSet>[1]) => sendLoggedSet(handlers, body);

  const afterStep = (step: RunStep, nextResolved: StepResolver, restSeconds: number) => {
    const round = rounds[step.round - 1]!;
    const next = findOpenStep(rounds, nextResolved);
    if (restSeconds > 0 && next) handlers.onStartRest(step.key, restSeconds);
    if (next === null) setReview({ kind: 'final' });
    else if (isRoundResolved(round, nextResolved)) setReview({ kind: 'round', round: step.round });
  };

  const markDone = async (step: RunStep): Promise<void> => {
    if (busy) return;
    setBusy(true);
    const values = { ...loggedDraft(step.item, step.setIndex, units), ...targetDraft(step.item, step.setIndex, units) };
    const outcome = await persistOneSet(new Set(), step.item, step.setIndex, values as SetRowState, undefined, send, units);
    setBusy(false);
    if (outcome === 'failed') {
      showToast(t('mobile.client.session.saveSetError'));
      return;
    }
    setDone((current) => new Set(current).add(step.key));
    afterStep(
      step,
      (candidate) => candidate.key === step.key || resolved(candidate),
      getRestSeconds(step.item, step.setIndex, defaultRest),
    );
  };

  const skip = (step: RunStep): void => {
    if (busy) return;
    setSkipped((current) => new Set(current).add(step.key));
    afterStep(step, (candidate) => candidate.key === step.key || resolved(candidate), 0);
  };

  const saveDrafts = async (drafts: Record<string, SetRowState>, scope: RunRound[]): Promise<boolean> => {
    setBusy(true);
    let failed = false;
    for (const round of scope) {
      for (const step of round.steps) {
        const values = drafts[step.key];
        if (!values) continue;
        const outcome = await persistOneSet(new Set(), step.item, step.setIndex, values, undefined, send, units);
        if (outcome === 'failed') failed = true;
      }
    }
    setBusy(false);
    if (failed) showToast(t('mobile.client.session.saveSetError'));
    return !failed;
  };

  const closeReview = (): void => {
    if (review?.kind === 'final') onComplete();
    setReview(null);
  };

  return { busy, closeReview, markDone, open, resolved, review, rounds, saveDrafts, setReview, skip, skipped, units };
}
