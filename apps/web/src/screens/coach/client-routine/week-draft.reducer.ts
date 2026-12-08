import type { RoutineEditorWeek } from '@trainerpro/shared';
import {
  applyOpToWeek,
  cloneWeek,
  dayOrderedItems,
  findDayItem,
  findWarmupItem,
  isTempId,
  sameRef,
} from './week-draft.mutators';
import type { DraftOp, ItemRef, WeekDraft } from './week-draft.types';

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

function replayOps(base: RoutineEditorWeek, ops: DraftOp[], alloc: (kind: string) => string): RoutineEditorWeek {
  const week = cloneWeek(base);
  for (const op of ops) applyOpToWeek(week, op, alloc);
  return week;
}

function isOpForItem(op: DraftOp, ref: ItemRef): boolean {
  if ('ref' in op && 'kind' in op.ref && sameRef(op.ref, ref)) return true;
  if (op.type === 'moveItem' && sameRef(op.ref, ref)) return true;
  if ('tempId' in op && op.tempId === ref.id) return true;
  return false;
}

function isItemReferencedByCopy(ops: DraftOp[], ref: ItemRef): boolean {
  return ops.some(
    (op) =>
      (op.type === 'duplicateItem' && sameRef(op.ref, ref)) ||
      (op.type === 'pasteItems' && op.items.some((item) => sameRef(item, ref))),
  );
}

function minimalMoves(before: ItemRef[], after: ItemRef[], dayId: string): DraftOp[] {
  const sim = [...before];
  const moves: DraftOp[] = [];
  for (let target = 0; target < after.length; target += 1) {
    const wanted = after[target]!;
    const current = sim.findIndex((item) => sameRef(item, wanted));
    if (current < 0 || current === target) continue;
    const [moved] = sim.splice(current, 1);
    sim.splice(target, 0, moved!);
    moves.push({ dayId, ref: wanted, toIndex: target, type: 'moveItem' });
  }
  return moves;
}

function compactMoveOp(
  draft: WeekDraft,
  op: Extract<DraftOp, { type: 'moveItem' }>,
  alloc: (k: string) => string,
): DraftOp[] {
  let tailStart = draft.ops.length;
  while (tailStart > 0 && draft.ops[tailStart - 1]!.type === 'moveItem') tailStart -= 1;
  const prefix = draft.ops.slice(0, tailStart);
  const trailing = draft.ops.slice(tailStart) as Array<Extract<DraftOp, { type: 'moveItem' }>>;
  const otherDayMoves = trailing.filter((entry) => entry.dayId !== op.dayId);
  const beforeWeek = replayOps(draft.base, [...prefix, ...otherDayMoves], alloc);
  const afterWeek = replayOps(draft.base, [...draft.ops, op], alloc);
  const beforeDay = beforeWeek.days.find((d) => d.id === op.dayId);
  const afterDay = afterWeek.days.find((d) => d.id === op.dayId);
  if (!beforeDay || !afterDay) return [...draft.ops, op];
  const beforeOrder = dayOrderedItems(beforeDay).map((i) => ({ id: i.id, kind: i.kind }));
  const afterOrder = dayOrderedItems(afterDay).map((i) => ({ id: i.id, kind: i.kind }));
  const moves = minimalMoves(beforeOrder, afterOrder, op.dayId);
  return [...prefix, ...otherDayMoves, ...moves];
}

function findTrailingCoalesceIndex(
  ops: DraftOp[],
  predicate: (op: DraftOp) => boolean,
  stopOn: (op: DraftOp) => boolean,
): number {
  for (let idx = ops.length - 1; idx >= 0; idx -= 1) {
    const candidate = ops[idx]!;
    if (predicate(candidate)) return idx;
    if (stopOn(candidate)) return -1;
  }
  return -1;
}

function mergePatchSet(draft: WeekDraft, op: Extract<DraftOp, { type: 'patchSet' }>): DraftOp[] {
  const idx = findTrailingCoalesceIndex(
    draft.ops,
    (candidate) => candidate.type === 'patchSet' && sameRef(candidate.ref, op.ref) && candidate.setId === op.setId,
    (candidate) => candidate.type === 'duplicateItem' || candidate.type === 'pasteItems' || candidate.type === 'removeSet',
  );
  const merged = idx >= 0 ? { ...(draft.ops[idx] as typeof op).patch, ...op.patch } : { ...op.patch };
  const baseItem = findDayItem(draft.base, op.ref);
  const baseSet = baseItem?.item.sets.find((s) => s.id === op.setId) as Record<string, unknown> | undefined;
  for (const key of Object.keys(merged)) {
    const baseline = baseSet ? baseSet[key] : null;
    if (sameJson(merged[key], baseline)) delete merged[key];
  }
  const nextOps = draft.ops.slice();
  if (Object.keys(merged).length === 0) {
    if (idx >= 0) nextOps.splice(idx, 1);
    return nextOps;
  }
  const nextOp: DraftOp = { ...op, patch: merged };
  if (idx >= 0) nextOps[idx] = nextOp;
  else nextOps.push(nextOp);
  return nextOps;
}

function mergeUpdateMeta(draft: WeekDraft, op: Extract<DraftOp, { type: 'updateMeta' }>): DraftOp[] {
  const idx = findTrailingCoalesceIndex(
    draft.ops,
    (candidate) => candidate.type === 'updateMeta' && sameRef(candidate.ref, op.ref),
    (candidate) => candidate.type === 'duplicateItem' || candidate.type === 'pasteItems' || candidate.type === 'replaceItem',
  );
  const merged: Record<string, unknown> = idx >= 0 ? { ...(draft.ops[idx] as typeof op).meta, ...op.meta } : { ...op.meta };
  const baseItem = findDayItem(draft.base, op.ref)?.item as Record<string, unknown> | undefined;
  for (const key of Object.keys(merged)) {
    const baseline = baseItem ? baseItem[key] : key === 'lockedFields' ? [] : null;
    if (sameJson(merged[key], baseline)) delete merged[key];
  }
  const nextOps = draft.ops.slice();
  if (Object.keys(merged).length === 0) {
    if (idx >= 0) nextOps.splice(idx, 1);
    return nextOps;
  }
  const nextOp: DraftOp = { ...op, meta: merged as typeof op.meta };
  if (idx >= 0) nextOps[idx] = nextOp;
  else nextOps.push(nextOp);
  return nextOps;
}

function mergePatchWarmupSet(draft: WeekDraft, op: Extract<DraftOp, { type: 'patchWarmupSet' }>): DraftOp[] {
  const idx = findTrailingCoalesceIndex(
    draft.ops,
    (candidate) =>
      candidate.type === 'patchWarmupSet' &&
      candidate.ref.dayId === op.ref.dayId &&
      candidate.ref.warmupId === op.ref.warmupId &&
      candidate.ref.itemId === op.ref.itemId &&
      candidate.setId === op.setId,
    (candidate) => candidate.type === 'removeWarmupSet' || candidate.type === 'setWarmups',
  );
  const merged = idx >= 0 ? { ...(draft.ops[idx] as typeof op).patch, ...op.patch } : { ...op.patch };
  const baseSet = findWarmupItem(draft.base, op.ref)?.item.sets.find((s) => s.id === op.setId) as
    | Record<string, unknown>
    | undefined;
  for (const key of Object.keys(merged)) {
    const baseline = baseSet ? baseSet[key] : null;
    if (sameJson(merged[key], baseline)) delete merged[key];
  }
  const nextOps = draft.ops.slice();
  if (Object.keys(merged).length === 0) {
    if (idx >= 0) nextOps.splice(idx, 1);
    return nextOps;
  }
  const nextOp: DraftOp = { ...op, patch: merged };
  if (idx >= 0) nextOps[idx] = nextOp;
  else nextOps.push(nextOp);
  return nextOps;
}

function mergeSaveNeats(draft: WeekDraft, op: Extract<DraftOp, { type: 'saveNeats' }>): DraftOp[] {
  const withoutOld = draft.ops.filter((candidate) => candidate.type !== 'saveNeats');
  const normBase = draft.base.neats.map((n) => ({ description: n.description ?? '', id: n.id, title: n.title }));
  const normNext = op.neats.map((n) => ({ description: n.description ?? '', id: n.id ?? '', title: n.title }));
  if (sameJson(normBase, normNext)) return withoutOld;
  return [...withoutOld, op];
}

function handleRemoveSet(draft: WeekDraft, op: Extract<DraftOp, { type: 'removeSet' }>): DraftOp[] {
  if (!isTempId(op.setId)) return [...draft.ops, op];
  const createdIdx = draft.ops.findIndex((candidate) => candidate.type === 'addSet' && candidate.tempSetId === op.setId);
  if (createdIdx < 0) return [...draft.ops, op];
  return draft.ops.filter(
    (candidate, idx) => idx !== createdIdx && !(candidate.type === 'patchSet' && candidate.setId === op.setId),
  );
}

function handleRemoveItem(draft: WeekDraft, op: Extract<DraftOp, { type: 'removeItem' }>): DraftOp[] {
  if (isTempId(op.ref.id) && !isItemReferencedByCopy(draft.ops, op.ref)) {
    const createdBy = draft.ops.find(
      (candidate) =>
        (candidate.type === 'addExercise' || candidate.type === 'addBlock' || candidate.type === 'duplicateItem') &&
        candidate.tempId === op.ref.id,
    );
    if (createdBy) {
      return draft.ops.filter((candidate) => candidate !== createdBy && !isOpForItem(candidate, op.ref));
    }
  }
  return [...draft.ops, op];
}

function handleRemoveDay(draft: WeekDraft, op: Extract<DraftOp, { type: 'removeDay' }>): DraftOp[] {
  if (!isTempId(op.dayId)) return [...draft.ops, op];
  return draft.ops.filter((candidate) => {
    if (candidate.type === 'addDay' && candidate.tempDayId === op.dayId) return false;
    if ('dayId' in candidate && candidate.dayId === op.dayId) return false;
    return true;
  });
}

function computeNextOps(draft: WeekDraft, op: DraftOp, alloc: (k: string) => string): DraftOp[] {
  switch (op.type) {
    case 'moveItem':
      return compactMoveOp(draft, op, alloc);
    case 'patchSet':
      return mergePatchSet(draft, op);
    case 'updateMeta':
      return mergeUpdateMeta(draft, op);
    case 'patchWarmupSet':
      return mergePatchWarmupSet(draft, op);
    case 'saveNeats':
      return mergeSaveNeats(draft, op);
    case 'removeSet':
      return handleRemoveSet(draft, op);
    case 'removeItem':
      return handleRemoveItem(draft, op);
    case 'removeDay':
      return handleRemoveDay(draft, op);
    case 'setWarmups': {
      const baseDay = draft.base.days.find((d) => d.id === op.dayId);
      const baseWarmupIds = baseDay?.warmups.map((w) => w.warmupTemplateId) ?? [];
      const nextIds = op.warmups.map((w) => w.warmupTemplateId);
      const hasWarmupChildOps = draft.ops.some((c) => 'ref' in c && 'warmupId' in c.ref && c.ref.dayId === op.dayId);
      if (!hasWarmupChildOps && sameJson(baseWarmupIds, nextIds)) {
        return draft.ops.filter((c) => !(c.type === 'setWarmups' && c.dayId === op.dayId));
      }
      return [...draft.ops, op];
    }
    default:
      return [...draft.ops, op];
  }
}

export function createWeekDraft(week: RoutineEditorWeek): WeekDraft {
  return {
    base: cloneWeek(week),
    current: cloneWeek(week),
    nextId: 1,
    ops: [],
  };
}

export function applyDraftOp(draft: WeekDraft, op: DraftOp): WeekDraft {
  let seq = draft.nextId;
  const alloc = (kind: string) => `draft:${kind}:${seq++}`;
  const preview = cloneWeek(draft.current);
  const clonedOp = JSON.parse(JSON.stringify(op)) as DraftOp;
  const applied = applyOpToWeek(preview, clonedOp, alloc);
  if (!applied) return draft;
  const nextOps = computeNextOps(draft, clonedOp, alloc);
  const current = replayOps(draft.base, nextOps, alloc);
  return { base: draft.base, current, nextId: seq, ops: nextOps };
}

export function hasWeekDraftChanges(draft: WeekDraft | null | undefined): boolean {
  return Boolean(draft && draft.ops.length > 0);
}
