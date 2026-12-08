import type { RoutineEditorWeek } from '@trainerpro/shared';
import { displayValue } from './ClientSeriesValue';
import { applyOpToWeek, cloneWeek, dayOrderedItems, findDayItem, findWarmupItem } from './week-draft.mutators';
import type { DraftOp, WeekDraft } from './week-draft.types';

type Translate = (key: string, options?: Record<string, unknown>) => string;

function formatPatchFields(patch: Record<string, unknown>, t: Translate): string {
  const dash = t('coach.routine.seriesTable.placeholderDash');
  return Object.entries(patch)
    .map(([key, value]) => {
      const label = t(`coach.clientRoutine.var.${key}`);
      if (value == null || value === '') return `${label}: ${dash}`;
      if (key === 'advancedTechnique' || key === 'note') return `${key}: ${String(value)}`;
      const formatted = displayValue({ [key]: value as number | string }, key as never) || String(value);
      return `${label}: ${formatted}`;
    })
    .join(', ');
}

function formatMetaFields(meta: Record<string, unknown>, t: Translate): string {
  const parts: string[] = [];
  if ('repsRange' in meta) {
    parts.push(`${t('coach.routine.block.repsRange')}: ${meta.repsRange ?? t('coach.routine.seriesTable.placeholderDash')}`);
  }
  if ('notes' in meta) {
    parts.push(
      `${t('coach.clientRoutine.itemNotes')}: ${meta.notes ? String(meta.notes) : t('coach.clientRoutine.note.empty')}`,
    );
  }
  if ('lockedFields' in meta) parts.push(t('coach.clientRoutine.edit.summary.locksUpdated'));
  if ('durationMinutes' in meta) parts.push(`${String(meta.durationMinutes)} min`);
  return parts.join(', ');
}

function summarizeItemOp(week: RoutineEditorWeek, op: DraftOp, t: Translate): string | null {
  if (op.type === 'patchSet') {
    const found = findDayItem(week, op.ref);
    const set = found?.item.sets.find((s) => s.id === op.setId);
    const name = found?.item.displayName ?? '';
    return t('coach.clientRoutine.edit.summary.patchSet', {
      fields: formatPatchFields(op.patch, t),
      item: name,
      set: (set?.setIndex ?? 0) + 1,
    });
  }
  if (op.type === 'updateMeta') {
    const found = findDayItem(week, op.ref);
    return t('coach.clientRoutine.edit.summary.updateMeta', {
      fields: formatMetaFields(op.meta as Record<string, unknown>, t),
      item: found?.item.displayName ?? '',
    });
  }
  if (op.type === 'moveItem') {
    const day = week.days.find((d) => d.id === op.dayId);
    if (!day) return null;
    const ordered = dayOrderedItems(day);
    const from = ordered.findIndex((i) => i.id === op.ref.id && i.kind === op.ref.kind);
    const item = from >= 0 ? ordered[from] : null;
    if (!item) return null;
    return t('coach.clientRoutine.edit.summary.moveItem', {
      day: day.title,
      from: from + 1,
      item: item.displayName,
      to: op.toIndex + 1,
    });
  }
  if (op.type === 'addSet' || op.type === 'removeSet') {
    const found = findDayItem(week, op.ref);
    const key =
      op.type === 'addSet' ? 'coach.clientRoutine.edit.summary.addSet' : 'coach.clientRoutine.edit.summary.removeSet';
    return t(key, { item: found?.item.displayName ?? '' });
  }
  if (op.type === 'replaceItem') {
    const found = findDayItem(week, op.ref);
    return t('coach.clientRoutine.edit.summary.replaceItem', {
      from: found?.item.displayName ?? '',
      to: op.displayName,
    });
  }
  if (op.type === 'duplicateItem' || op.type === 'removeItem') {
    const found = findDayItem(week, op.ref);
    const key =
      op.type === 'duplicateItem'
        ? 'coach.clientRoutine.edit.summary.duplicateItem'
        : 'coach.clientRoutine.edit.summary.removeItem';
    return t(key, { day: found?.day.title ?? '', item: found?.item.displayName ?? '' });
  }
  return null;
}

function summarizeDayOp(week: RoutineEditorWeek, op: DraftOp, t: Translate): string | null {
  if (op.type === 'addExercise' || op.type === 'addBlock') {
    const day = week.days.find((d) => d.id === op.dayId);
    const item = op.type === 'addExercise' ? op.displayName : op.block.displayName;
    return t('coach.clientRoutine.edit.summary.addItem', { day: day?.title ?? '', item });
  }
  if (op.type === 'pasteItems') {
    const day = week.days.find((d) => d.id === op.dayId);
    return t('coach.clientRoutine.edit.summary.pasteItems', { count: op.items.length, day: day?.title ?? '' });
  }
  if (op.type === 'setGroup') {
    const day = week.days.find((d) => d.id === op.dayId);
    if (!op.groupType) return t('coach.clientRoutine.edit.summary.ungroup', { day: day?.title ?? '' });
    return t('coach.clientRoutine.edit.summary.group', {
      count: op.items.length,
      day: day?.title ?? '',
      group: t(`coach.clientRoutine.group.${op.groupType}`),
    });
  }
  if (op.type === 'setWarmups') {
    const day = week.days.find((d) => d.id === op.dayId);
    return t('coach.clientRoutine.edit.summary.warmups', { count: op.warmups.length, day: day?.title ?? '' });
  }
  if (op.type === 'addDay') return t('coach.clientRoutine.edit.summary.addDay', { title: op.title });
  if (op.type === 'renameDay') {
    const day = week.days.find((d) => d.id === op.dayId);
    return t('coach.clientRoutine.edit.summary.renameDay', { from: day?.title ?? '', to: op.title });
  }
  if (op.type === 'removeDay') {
    const day = week.days.find((d) => d.id === op.dayId);
    return t('coach.clientRoutine.edit.summary.removeDay', { title: day?.title ?? '' });
  }
  if (op.type === 'saveNeats') return t('coach.clientRoutine.edit.summary.neats');
  return summarizeWarmupOp(week, op, t);
}

function summarizeWarmupOp(week: RoutineEditorWeek, op: DraftOp, t: Translate): string | null {
  if (op.type === 'addWarmupItem') {
    return t('coach.clientRoutine.edit.summary.addWarmupItem', { item: op.item.displayName });
  }
  if (op.type === 'replaceWarmupItem') {
    const found = findWarmupItem(week, op.ref);
    return t('coach.clientRoutine.edit.summary.replaceItem', {
      from: found?.item.displayName ?? '',
      to: op.displayName,
    });
  }
  if (op.type === 'removeWarmupItem') {
    const found = findWarmupItem(week, op.ref);
    return t('coach.clientRoutine.edit.summary.removeWarmupItem', { item: found?.item.displayName ?? '' });
  }
  if (
    op.type === 'updateWarmupItem' ||
    op.type === 'addWarmupSet' ||
    op.type === 'removeWarmupSet' ||
    op.type === 'patchWarmupSet'
  ) {
    const found = findWarmupItem(week, op.ref);
    return t('coach.clientRoutine.edit.summary.editWarmupItem', { item: found?.item.displayName ?? '' });
  }
  return null;
}

export function buildWeekDraftSummary(draft: WeekDraft, t: Translate): string[] {
  const shadow = cloneWeek(draft.base);
  let seq = 1;
  const alloc = (kind: string) => `summary:${kind}:${seq++}`;
  const lines: string[] = [];
  for (const op of draft.ops) {
    const line = summarizeItemOp(shadow, op, t) ?? summarizeDayOp(shadow, op, t);
    if (line) lines.push(line);
    applyOpToWeek(shadow, JSON.parse(JSON.stringify(op)) as DraftOp, alloc);
  }
  return lines;
}
