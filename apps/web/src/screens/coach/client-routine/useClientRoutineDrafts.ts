import { useMemo, useState } from 'react';
import type { RoutineEditorWeek } from '@trainerpro/shared';
import { useClientRoutineBatchApi } from '../../../data/hooks/useClientRoutine';
import { applyWeekDraft } from './week-draft.apply';
import { applyDraftOp, createWeekDraft, hasWeekDraftChanges } from './week-draft.reducer';
import { buildWeekDraftSummary } from './week-draft.summary';
import type { DraftOp, WeekDraft } from './week-draft.types';

type Translate = (key: string, options?: Record<string, unknown>) => string;

export function useClientRoutineDrafts(clientId: string, t: Translate) {
  const batch = useClientRoutineBatchApi(clientId);
  const [drafts, setDrafts] = useState<Record<string, WeekDraft>>({});
  const [confirmWeekId, setConfirmWeekId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const startEdit = (week: RoutineEditorWeek) => {
    setDrafts((current) => (current[week.id] ? current : { ...current, [week.id]: createWeekDraft(week) }));
  };

  const discardEdit = (weekId: string) => {
    setConfirmWeekId((current) => (current === weekId ? null : current));
    setSaveError(null);
    setDrafts((current) => {
      if (!(weekId in current)) return current;
      const next = { ...current };
      delete next[weekId];
      return next;
    });
  };

  const dispatch = (week: RoutineEditorWeek, op: DraftOp) => {
    setDrafts((current) => {
      const existing = current[week.id] ?? createWeekDraft(week);
      return { ...current, [week.id]: applyDraftOp(existing, op) };
    });
  };

  const confirmSave = async (weekId: string): Promise<boolean> => {
    const draft = drafts[weekId];
    if (!draft || !hasWeekDraftChanges(draft)) return false;
    setSaving(true);
    setSaveError(null);
    try {
      await applyWeekDraft(draft, batch.forWeek(weekId));
      await batch.refresh();
      discardEdit(weekId);
      return true;
    } catch {
      setSaveError(t('coach.clientRoutine.saveError'));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const confirmDraft = confirmWeekId ? drafts[confirmWeekId] : undefined;
  const confirmSummary = useMemo(() => (confirmDraft ? buildWeekDraftSummary(confirmDraft, t) : []), [confirmDraft, t]);

  return {
    closeConfirm: () => {
      setConfirmWeekId(null);
      setSaveError(null);
    },
    confirmSave,
    confirmSummary,
    confirmWeekId,
    discardEdit,
    dispatch,
    drafts,
    openConfirm: (weekId: string) => {
      setSaveError(null);
      setConfirmWeekId(weekId);
    },
    saveError,
    saving,
    startEdit,
  };
}
