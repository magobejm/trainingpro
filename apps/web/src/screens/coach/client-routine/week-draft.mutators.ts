import {
  resolveLockedFields,
  type RoutineEditorBlock,
  type RoutineEditorBlockSet,
  type RoutineEditorDay,
  type RoutineEditorExercise,
  type RoutineEditorItemKind,
  type RoutineEditorSet,
  type RoutineEditorWarmup,
  type RoutineEditorWarmupItem,
  type RoutineEditorWeek,
} from '@trainerpro/shared';
import type { BlockKind, DraftOp, ItemRef, WarmupItemRef } from './week-draft.types';

export const TEMP_PREFIX = 'draft:';
export const isTempId = (id: string): boolean => id.startsWith(TEMP_PREFIX);

export function cloneWeek(week: RoutineEditorWeek): RoutineEditorWeek {
  return JSON.parse(JSON.stringify(week)) as RoutineEditorWeek;
}

export type OrderedDayItem = (RoutineEditorExercise & { kind: 'exercise' }) | RoutineEditorBlock;

export function dayOrderedItems(day: RoutineEditorDay): OrderedDayItem[] {
  const exercises = day.exercises.map((exercise) => ({ ...exercise, kind: 'exercise' as const }));
  return [...exercises, ...day.blocks].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function sameRef(a: ItemRef, b: ItemRef): boolean {
  return a.id === b.id && a.kind === b.kind;
}

export function nextSortOrder(day: RoutineEditorDay): number {
  const max = [...day.exercises, ...day.blocks].reduce((acc, item) => Math.max(acc, item.sortOrder), -1);
  return max + 1;
}

export function findDayItem(
  week: RoutineEditorWeek,
  ref: ItemRef,
): { day: RoutineEditorDay; item: RoutineEditorExercise | RoutineEditorBlock } | null {
  for (const day of week.days) {
    const list = ref.kind === 'exercise' ? day.exercises : day.blocks.filter((b) => b.kind === ref.kind);
    const found = list.find((item) => item.id === ref.id);
    if (found) return { day, item: found };
  }
  return null;
}

export function findWarmupItem(
  week: RoutineEditorWeek,
  ref: WarmupItemRef,
): { day: RoutineEditorDay; item: RoutineEditorWarmupItem; warmup: RoutineEditorWarmup } | null {
  const day = week.days.find((d) => d.id === ref.dayId);
  const warmup = day?.warmups.find((w) => w.id === ref.warmupId);
  const item = warmup?.items.find((entry) => entry.id === ref.itemId);
  return day && warmup && item ? { day, item, warmup } : null;
}

export function emptyBlockSet(id: string, setIndex: number, durationSeconds: number | null = null): RoutineEditorBlockSet {
  return {
    advancedTechnique: null,
    distanceMeters: null,
    durationSeconds,
    fcMaxPct: null,
    fcMaxPctMax: null,
    fcReservePct: null,
    fcReservePctMax: null,
    heartRate: null,
    heartRateMax: null,
    id,
    logged: null,
    note: null,
    reps: null,
    restSeconds: null,
    rir: null,
    rom: null,
    rpe: null,
    setIndex,
    weightKg: null,
  };
}

export function emptyStrengthSet(id: string, setIndex: number): RoutineEditorSet {
  return {
    advancedTechnique: null,
    id,
    logged: null,
    note: null,
    reps: null,
    restSeconds: null,
    rir: null,
    rpe: null,
    setIndex,
    weightKg: null,
  };
}

export function defaultBlockConfig(kind: BlockKind): { durationMinutes: number | null; sets: Array<number | null> } {
  if (kind === 'cardio') return { durationMinutes: null, sets: [null] };
  if (kind === 'sport') return { durationMinutes: 30, sets: [null] };
  if (kind === 'isometric') return { durationMinutes: null, sets: [30, 30, 30] };
  return { durationMinutes: null, sets: [null, null, null] };
}

function mutateItemOps(week: RoutineEditorWeek, op: DraftOp, alloc: (kind: string) => string): boolean {
  if (op.type === 'patchSet') {
    const found = findDayItem(week, op.ref);
    const set = found?.item.sets.find((s) => s.id === op.setId) as Record<string, unknown> | undefined;
    if (!set) return false;
    Object.assign(set, op.patch);
    return true;
  }
  if (op.type === 'updateMeta') {
    const found = findDayItem(week, op.ref);
    if (!found) return false;
    Object.assign(found.item, op.meta);
    return true;
  }
  if (op.type === 'moveItem') {
    return mutateMoveItem(week, op.dayId, op.ref, op.toIndex);
  }
  if (op.type === 'addSet') {
    return mutateAddSet(week, op, alloc);
  }
  if (op.type === 'removeSet') {
    const found = findDayItem(week, op.ref);
    if (!found || found.item.sets.length <= 1) return false;
    const filtered = found.item.sets.filter((s) => s.id !== op.setId);
    if (filtered.length === found.item.sets.length) return false;
    filtered.forEach((s, index) => {
      s.setIndex = index;
    });
    found.item.sets = filtered as typeof found.item.sets;
    return true;
  }
  if (op.type === 'replaceItem') {
    const found = findDayItem(week, op.ref);
    if (!found) return false;
    found.item.displayName = op.displayName;
    if (op.ref.kind === 'exercise') (found.item as RoutineEditorExercise).exerciseLibraryId = op.libraryId;
    return true;
  }
  if (op.type === 'removeItem') {
    const found = findDayItem(week, op.ref);
    if (!found) return false;
    if (op.ref.kind === 'exercise') found.day.exercises = found.day.exercises.filter((e) => e.id !== op.ref.id);
    else found.day.blocks = found.day.blocks.filter((b) => b.id !== op.ref.id);
    return true;
  }
  return false;
}

function mutateMoveItem(week: RoutineEditorWeek, dayId: string, ref: ItemRef, toIndex: number): boolean {
  const day = week.days.find((d) => d.id === dayId);
  if (!day) return false;
  const ordered = dayOrderedItems(day);
  const from = ordered.findIndex((item) => item.id === ref.id && item.kind === ref.kind);
  if (from < 0) return false;
  const target = Math.max(0, Math.min(toIndex, ordered.length - 1));
  if (from === target) return false;
  const [moved] = ordered.splice(from, 1);
  ordered.splice(target, 0, moved!);
  ordered.forEach((entry, index) => {
    const list = entry.kind === 'exercise' ? day.exercises : day.blocks;
    const targetItem = list.find((item) => item.id === entry.id);
    if (targetItem) targetItem.sortOrder = index;
  });
  return true;
}

function mutateAddSet(week: RoutineEditorWeek, op: Extract<DraftOp, { type: 'addSet' }>, alloc: (k: string) => string) {
  const found = findDayItem(week, op.ref);
  if (!found) return false;
  const last = found.item.sets[found.item.sets.length - 1];
  const nextIndex = last ? last.setIndex + 1 : 0;
  const setId = op.tempSetId ?? alloc('set');
  op.tempSetId = setId;
  const base = last
    ? { ...JSON.parse(JSON.stringify(last)), id: setId, logged: null, setIndex: nextIndex }
    : op.ref.kind === 'exercise'
      ? emptyStrengthSet(setId, nextIndex)
      : emptyBlockSet(setId, nextIndex);
  (found.item.sets as Array<Record<string, unknown>>).push(base);
  return true;
}

function cloneToDay(
  sourceDayItem: { day: RoutineEditorDay; item: RoutineEditorExercise | RoutineEditorBlock },
  targetDay: RoutineEditorDay,
  kind: RoutineEditorItemKind,
  ids: { tempId: string; tempSetIds: string[] },
) {
  const clone = JSON.parse(JSON.stringify(sourceDayItem.item)) as Record<string, unknown> & {
    sets: Array<Record<string, unknown>>;
  };
  clone.id = ids.tempId;
  clone.groupId = null;
  clone.sortOrder = nextSortOrder(targetDay);
  clone.sets = clone.sets.map((s, idx) => ({
    ...s,
    id: ids.tempSetIds[idx] ?? s.id,
    logged: null,
    setIndex: idx,
  }));
  if (kind === 'exercise') targetDay.exercises.push(clone as unknown as RoutineEditorExercise);
  else targetDay.blocks.push(clone as unknown as RoutineEditorBlock);
}

function mutateDayContentOps(week: RoutineEditorWeek, op: DraftOp, alloc: (k: string) => string): boolean {
  if (op.type === 'addExercise') {
    const day = week.days.find((d) => d.id === op.dayId);
    if (!day) return false;
    op.tempId = op.tempId ?? alloc('item');
    op.tempSetIds = op.tempSetIds ?? Array.from({ length: op.setsCount }, () => alloc('set'));
    day.exercises.push({
      displayName: op.displayName,
      durationMinutes: null,
      exerciseLibraryId: op.exerciseLibraryId,
      groupId: null,
      id: op.tempId,
      lockedFields: [],
      notes: null,
      repsRange: null,
      restSeconds: null,
      sets: op.tempSetIds.map((id, idx) => emptyStrengthSet(id, idx)),
      sortOrder: nextSortOrder(day),
    });
    return true;
  }
  if (op.type === 'addBlock') {
    const day = week.days.find((d) => d.id === op.dayId);
    if (!day) return false;
    const cfg = defaultBlockConfig(op.block.kind);
    op.tempId = op.tempId ?? alloc('item');
    op.tempSetIds = op.tempSetIds ?? cfg.sets.map(() => alloc('set'));
    day.blocks.push({
      displayName: op.block.displayName,
      durationMinutes: cfg.durationMinutes,
      groupId: null,
      id: op.tempId,
      kind: op.block.kind,
      lockedFields: resolveLockedFields(op.block.kind),
      notes: null,
      repsRange: null,
      sets: cfg.sets.map((dur, idx) => emptyBlockSet(op.tempSetIds![idx]!, idx, dur)),
      sortOrder: nextSortOrder(day),
    });
    return true;
  }
  if (op.type === 'duplicateItem') {
    const found = findDayItem(week, op.ref);
    if (!found) return false;
    op.tempId = op.tempId ?? alloc('item');
    op.tempSetIds = op.tempSetIds ?? found.item.sets.map(() => alloc('set'));
    cloneToDay(found, found.day, op.ref.kind, { tempId: op.tempId, tempSetIds: op.tempSetIds });
    return true;
  }
  if (op.type === 'pasteItems') {
    const targetDay = week.days.find((d) => d.id === op.dayId);
    if (!targetDay || op.items.length === 0) return false;
    const allocated: Array<{ tempId: string; tempSetIds: string[] }> = [];
    op.items.forEach((ref, idx) => {
      const found = findDayItem(week, ref);
      if (!found) return;
      const spec = op.tempItems?.[idx] ?? {
        tempId: alloc('item'),
        tempSetIds: found.item.sets.map(() => alloc('set')),
      };
      allocated.push(spec);
      cloneToDay(found, targetDay, ref.kind, spec);
    });
    op.tempItems = allocated;
    return allocated.length > 0;
  }
  return mutateDayStructureOps(week, op, alloc);
}

function mutateDayStructureOps(week: RoutineEditorWeek, op: DraftOp, alloc: (k: string) => string): boolean {
  if (op.type === 'setGroup') {
    const day = week.days.find((d) => d.id === op.dayId);
    if (!day) return false;
    const refs = new Set(op.items.map((item) => `${item.kind}:${item.id}`));
    const items = dayOrderedItems(day).filter((item) => refs.has(`${item.kind}:${item.id}`));
    if (op.groupType === null) {
      const removedGroupIds = new Set(items.map((i) => i.groupId).filter(Boolean));
      day.groups = day.groups.filter((g) => !removedGroupIds.has(g.id));
      [...day.exercises, ...day.blocks].forEach((entry) => {
        if (entry.groupId && removedGroupIds.has(entry.groupId)) entry.groupId = null;
      });
      return true;
    }
    const groupId = alloc('group');
    day.groups.push({ groupType: op.groupType, id: groupId, note: null });
    [...day.exercises, ...day.blocks].forEach((entry) => {
      const kind: RoutineEditorItemKind = 'kind' in entry ? entry.kind : 'exercise';
      if (refs.has(`${kind}:${entry.id}`)) entry.groupId = groupId;
    });
    return true;
  }
  if (op.type === 'setWarmups') {
    const day = week.days.find((d) => d.id === op.dayId);
    if (!day) return false;
    const tempIds = { ...(op.tempWarmupIds ?? {}) };
    day.warmups = op.warmups.map((pick) => {
      const existing = day.warmups.find((w) => w.warmupTemplateId === pick.warmupTemplateId);
      if (existing) return existing;
      const id = tempIds[pick.warmupTemplateId] ?? alloc('warmup');
      tempIds[pick.warmupTemplateId] = id;
      return { id, items: [], name: pick.name, warmupTemplateId: pick.warmupTemplateId };
    });
    op.tempWarmupIds = tempIds;
    return true;
  }
  return mutateWeekAndWarmupOps(week, op, alloc);
}

function mutateWeekAndWarmupOps(week: RoutineEditorWeek, op: DraftOp, alloc: (k: string) => string): boolean {
  if (op.type === 'addDay') {
    const dayId = op.tempDayId ?? alloc('day');
    op.tempDayId = dayId;
    const nextIndex = week.days.reduce((max, d) => Math.max(max, d.dayIndex), -1) + 1;
    week.days.push({
      blocks: [],
      dayIndex: nextIndex,
      editable: true,
      exercises: [],
      extra: true,
      groups: [],
      id: dayId,
      outcome: 'pending',
      planned: false,
      scheduledDates: [],
      title: op.title,
      warmups: [],
    });
    return true;
  }
  if (op.type === 'renameDay') {
    const day = week.days.find((d) => d.id === op.dayId);
    if (!day) return false;
    day.title = op.title;
    return true;
  }
  if (op.type === 'removeDay') {
    const before = week.days.length;
    week.days = week.days.filter((d) => d.id !== op.dayId);
    return week.days.length !== before;
  }
  if (op.type === 'saveNeats') {
    week.neats = op.neats.map((n, index) => ({
      description: n.description ?? '',
      id: n.id ?? alloc(`neat-${index}`),
      title: n.title,
    }));
    return true;
  }
  return mutateWarmupDetailOps(week, op, alloc);
}

function mutateWarmupDetailOps(week: RoutineEditorWeek, op: DraftOp, alloc: (k: string) => string): boolean {
  if (op.type === 'addWarmupItem') return mutateAddWarmupItem(week, op, alloc);
  if (op.type === 'updateWarmupItem') {
    const found = findWarmupItem(week, op.ref);
    if (!found) return false;
    Object.assign(found.item, op.meta);
    return true;
  }
  if (op.type === 'replaceWarmupItem') {
    const found = findWarmupItem(week, op.ref);
    if (!found) return false;
    found.item.displayName = op.displayName;
    return true;
  }
  if (op.type === 'removeWarmupItem') {
    const day = week.days.find((d) => d.id === op.ref.dayId);
    const warmup = day?.warmups.find((w) => w.id === op.ref.warmupId);
    if (!warmup) return false;
    warmup.items = warmup.items.filter((i) => i.id !== op.ref.itemId);
    return true;
  }
  return mutateWarmupSetOps(week, op);
}

function mutateAddWarmupItem(
  week: RoutineEditorWeek,
  op: Extract<DraftOp, { type: 'addWarmupItem' }>,
  alloc: (k: string) => string,
) {
  const day = week.days.find((d) => d.id === op.ref.dayId);
  const warmup = day?.warmups.find((w) => w.id === op.ref.warmupId);
  if (!warmup) return false;
  const itemId = op.tempId ?? alloc('witem');
  op.tempId = itemId;
  const kind = op.item.kind;
  const sets =
    kind === 'exercise' || kind === 'isometric' || kind === 'mobility' || kind === 'plio'
      ? [0, 1, 2].map((idx) => emptyBlockSet(`${itemId}:${idx}`, idx, kind === 'isometric' ? 30 : null))
      : [emptyBlockSet(`${itemId}:0`, 0, null)];
  warmup.items.push({
    displayName: op.item.displayName,
    durationMinutes: kind === 'sport' ? 30 : null,
    groupId: null,
    id: itemId,
    kind,
    lockedFields: resolveLockedFields(kind === 'exercise' ? 'strength' : kind),
    notes: null,
    repsRange: null,
    sets,
    sortOrder: warmup.items.reduce((max, i) => Math.max(max, i.sortOrder), -1) + 1,
  });
  return true;
}

function mutateWarmupSetOps(week: RoutineEditorWeek, op: DraftOp): boolean {
  if (op.type === 'addWarmupSet') {
    const found = findWarmupItem(week, op.ref);
    if (!found) return false;
    const last = found.item.sets[found.item.sets.length - 1];
    const nextIdx = last ? last.setIndex + 1 : 0;
    const next = last
      ? { ...JSON.parse(JSON.stringify(last)), id: `${found.item.id}:${nextIdx}`, logged: null, setIndex: nextIdx }
      : emptyBlockSet(`${found.item.id}:${nextIdx}`, nextIdx);
    found.item.sets.push(next);
    return true;
  }
  if (op.type === 'removeWarmupSet') {
    const found = findWarmupItem(week, op.ref);
    if (!found || found.item.sets.length <= 1) return false;
    const kept = found.item.sets.filter((s) => s.id !== op.setId);
    if (kept.length === found.item.sets.length) return false;
    kept.forEach((s, idx) => {
      s.setIndex = idx;
      s.id = `${found.item.id}:${idx}`;
    });
    found.item.sets = kept;
    return true;
  }
  if (op.type === 'patchWarmupSet') {
    const found = findWarmupItem(week, op.ref);
    const set = found?.item.sets.find((s) => s.id === op.setId) as Record<string, unknown> | undefined;
    if (!set) return false;
    Object.assign(set, op.patch);
    return true;
  }
  return false;
}

export function applyOpToWeek(week: RoutineEditorWeek, op: DraftOp, alloc: (kind: string) => string): boolean {
  return mutateItemOps(week, op, alloc) || mutateDayContentOps(week, op, alloc);
}
