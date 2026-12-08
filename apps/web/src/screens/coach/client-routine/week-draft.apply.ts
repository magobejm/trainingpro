import type { RoutineEditorResponse, RoutineEditorWeek } from '@trainerpro/shared';
import { dayOrderedItems } from './week-draft.mutators';
import type { DraftOp, ItemRef, NeatDraftInput, WarmupItemRef, WarmupRef, WeekDraft } from './week-draft.types';

export type WeekDraftApi = {
  addBlock: (input: {
    block: { displayName: string; kind: string; libraryId: string };
    dayId: string;
  }) => Promise<RoutineEditorWeek>;
  addDay: (title: string) => Promise<RoutineEditorResponse>;
  addExercise: (input: {
    dayId: string;
    exercise: { displayName: string; exerciseLibraryId: string; sets: Array<{ reps?: number | null }> };
  }) => Promise<RoutineEditorWeek>;
  addSet: (ref: ItemRef) => Promise<RoutineEditorWeek>;
  addWarmupItem: (input: {
    item: { displayName: string; kind: string; libraryId: string };
    ref: WarmupRef;
  }) => Promise<RoutineEditorWeek>;
  addWarmupSet: (ref: WarmupItemRef) => Promise<RoutineEditorWeek>;
  duplicateItem: (ref: ItemRef) => Promise<RoutineEditorWeek>;
  moveItem: (input: { ref: ItemRef; toIndex: number }) => Promise<RoutineEditorWeek>;
  pasteItems: (input: { dayId: string; items: ItemRef[] }) => Promise<RoutineEditorWeek>;
  patchItemSet: (input: { patch: Record<string, unknown>; ref: ItemRef; setId: string }) => Promise<RoutineEditorWeek>;
  patchWarmupSet: (input: {
    patch: Record<string, unknown>;
    ref: WarmupItemRef;
    setId: string;
  }) => Promise<RoutineEditorWeek>;
  removeDay: (dayId: string) => Promise<RoutineEditorResponse>;
  removeExercise: (exerciseId: string) => Promise<RoutineEditorWeek>;
  removeItem: (ref: ItemRef) => Promise<RoutineEditorWeek>;
  removeSet: (input: { ref: ItemRef; setId: string }) => Promise<RoutineEditorWeek>;
  removeWarmupItem: (ref: WarmupItemRef) => Promise<RoutineEditorWeek>;
  removeWarmupSet: (input: { ref: WarmupItemRef; setId: string }) => Promise<RoutineEditorWeek>;
  renameDay: (input: { dayId: string; title: string }) => Promise<RoutineEditorResponse>;
  replaceItem: (input: { displayName: string; libraryId: string; ref: ItemRef }) => Promise<RoutineEditorWeek>;
  replaceWarmupItem: (input: { displayName: string; libraryId: string; ref: WarmupItemRef }) => Promise<RoutineEditorWeek>;
  saveNeats: (neats: NeatDraftInput[]) => Promise<RoutineEditorWeek>;
  setGroup: (input: {
    dayId: string;
    groupType: 'CIRCUIT' | 'SUPERSET' | null;
    items: ItemRef[];
  }) => Promise<RoutineEditorWeek>;
  setWarmups: (input: { dayId: string; warmupTemplateIds: string[] }) => Promise<RoutineEditorWeek>;
  updateMeta: (input: { meta: Record<string, unknown>; ref: ItemRef }) => Promise<RoutineEditorWeek>;
  updateWarmupItem: (input: { meta: Record<string, unknown>; ref: WarmupItemRef }) => Promise<RoutineEditorWeek>;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createResolver() {
  const idMap = new Map<string, string>();
  const resolveId = (id: string) => idMap.get(id) ?? id;
  const resolveRef = (ref: ItemRef): ItemRef => ({ id: resolveId(ref.id), kind: ref.kind });
  const resolveWarmupRef = (ref: WarmupRef): WarmupRef => ({
    dayId: resolveId(ref.dayId),
    warmupId: resolveId(ref.warmupId),
  });
  const resolveWarmupItemRef = (ref: WarmupItemRef): WarmupItemRef => ({
    ...resolveWarmupRef(ref),
    itemId: resolveId(ref.itemId),
  });
  const resolveWarmupSetId = (setId: string) => {
    const colon = setId.lastIndexOf(':');
    if (colon <= 0) return resolveId(setId);
    const prefix = setId.slice(0, colon);
    return `${resolveId(prefix)}${setId.slice(colon)}`;
  };
  return { idMap, resolveId, resolveRef, resolveWarmupItemRef, resolveWarmupRef, resolveWarmupSetId };
}

type Resolver = ReturnType<typeof createResolver>;

function mapSets(tempSetIds: string[] | undefined, realSets: Array<{ id: string }>, idMap: Map<string, string>) {
  if (!tempSetIds) return;
  tempSetIds.forEach((tempId, idx) => {
    const real = realSets[idx];
    if (real) idMap.set(tempId, real.id);
  });
}

function findContainingDayId(week: RoutineEditorWeek, ref: ItemRef): string | null {
  for (const day of week.days) {
    const list = ref.kind === 'exercise' ? day.exercises : day.blocks.filter((b) => b.kind === ref.kind);
    if (list.some((item) => item.id === ref.id)) return day.id;
  }
  return null;
}

async function execItemOp(
  op: DraftOp,
  week: RoutineEditorWeek,
  api: WeekDraftApi,
  res: Resolver,
): Promise<RoutineEditorWeek | null> {
  if (op.type === 'patchSet') {
    return api.patchItemSet({ patch: op.patch, ref: res.resolveRef(op.ref), setId: res.resolveId(op.setId) });
  }
  if (op.type === 'updateMeta') {
    return api.updateMeta({ meta: op.meta, ref: res.resolveRef(op.ref) });
  }
  if (op.type === 'moveItem') {
    return api.moveItem({ ref: res.resolveRef(op.ref), toIndex: op.toIndex });
  }
  if (op.type === 'addSet') {
    const ref = res.resolveRef(op.ref);
    const dayId = findContainingDayId(week, ref);
    const prevSets =
      week.days.find((d) => d.id === dayId)?.[ref.kind === 'exercise' ? 'exercises' : 'blocks'].find((i) => i.id === ref.id)
        ?.sets ?? [];
    const prevIds = new Set(prevSets.map((s) => s.id));
    const next = await api.addSet(ref);
    const createdSets =
      next.days.find((d) => d.id === dayId)?.[ref.kind === 'exercise' ? 'exercises' : 'blocks'].find((i) => i.id === ref.id)
        ?.sets ?? [];
    const created = createdSets.find((s) => !prevIds.has(s.id)) ?? createdSets.at(-1);
    if (op.tempSetId && created) res.idMap.set(op.tempSetId, created.id);
    return next;
  }
  if (op.type === 'removeSet') {
    return api.removeSet({ ref: res.resolveRef(op.ref), setId: res.resolveId(op.setId) });
  }
  if (op.type === 'replaceItem') {
    return api.replaceItem({ displayName: op.displayName, libraryId: op.libraryId, ref: res.resolveRef(op.ref) });
  }
  if (op.type === 'removeItem') {
    const ref = res.resolveRef(op.ref);
    return ref.kind === 'exercise' ? api.removeExercise(ref.id) : api.removeItem(ref);
  }
  return null;
}

async function execCreationOp(
  op: DraftOp,
  week: RoutineEditorWeek,
  api: WeekDraftApi,
  res: Resolver,
): Promise<RoutineEditorWeek | null> {
  if (op.type === 'addExercise') {
    const dayId = res.resolveId(op.dayId);
    const prevIds = new Set(week.days.find((d) => d.id === dayId)?.exercises.map((e) => e.id) ?? []);
    const next = await api.addExercise({
      dayId,
      exercise: {
        displayName: op.displayName,
        exerciseLibraryId: op.exerciseLibraryId,
        sets: Array.from({ length: op.setsCount }, () => ({})),
      },
    });
    const ex = next.days.find((d) => d.id === dayId)?.exercises.find((e) => !prevIds.has(e.id));
    if (ex) {
      if (op.tempId) res.idMap.set(op.tempId, ex.id);
      mapSets(op.tempSetIds, ex.sets, res.idMap);
    }
    return next;
  }
  if (op.type === 'addBlock') {
    const dayId = res.resolveId(op.dayId);
    const prevIds = new Set(week.days.find((d) => d.id === dayId)?.blocks.map((b) => b.id) ?? []);
    const next = await api.addBlock({ block: op.block, dayId });
    const blk = next.days.find((d) => d.id === dayId)?.blocks.find((b) => !prevIds.has(b.id));
    if (blk) {
      if (op.tempId) res.idMap.set(op.tempId, blk.id);
      mapSets(op.tempSetIds, blk.sets, res.idMap);
    }
    return next;
  }
  if (op.type === 'duplicateItem') {
    const ref = res.resolveRef(op.ref);
    const dayId = findContainingDayId(week, ref);
    const prevDay = week.days.find((d) => d.id === dayId);
    const prevIds = new Set([...(prevDay?.exercises ?? []), ...(prevDay?.blocks ?? [])].map((i) => i.id));
    const next = await api.duplicateItem(ref);
    const nextDay = next.days.find((d) => d.id === dayId);
    const created = nextDay ? dayOrderedItems(nextDay).find((i) => !prevIds.has(i.id)) : undefined;
    if (created) {
      if (op.tempId) res.idMap.set(op.tempId, created.id);
      mapSets(op.tempSetIds, created.sets, res.idMap);
    }
    return next;
  }
  if (op.type === 'pasteItems') {
    const dayId = res.resolveId(op.dayId);
    const prevDay = week.days.find((d) => d.id === dayId);
    const prevKeys = new Set(prevDay ? dayOrderedItems(prevDay).map((i) => `${i.kind}:${i.id}`) : []);
    const next = await api.pasteItems({ dayId, items: op.items.map(res.resolveRef) });
    const nextDay = next.days.find((d) => d.id === dayId);
    const created = nextDay ? dayOrderedItems(nextDay).filter((i) => !prevKeys.has(`${i.kind}:${i.id}`)) : [];
    (op.tempItems ?? []).forEach((spec, idx) => {
      const real = created[idx];
      if (!real) return;
      res.idMap.set(spec.tempId, real.id);
      mapSets(spec.tempSetIds, real.sets, res.idMap);
    });
    return next;
  }
  return null;
}

async function execWeekAndWarmupOp(
  op: DraftOp,
  week: RoutineEditorWeek,
  api: WeekDraftApi,
  res: Resolver,
): Promise<RoutineEditorWeek | null> {
  if (op.type === 'setGroup') {
    return api.setGroup({
      dayId: res.resolveId(op.dayId),
      groupType: op.groupType,
      items: op.items.map(res.resolveRef),
    });
  }
  if (op.type === 'setWarmups') {
    const dayId = res.resolveId(op.dayId);
    const next = await api.setWarmups({ dayId, warmupTemplateIds: op.warmups.map((w) => w.warmupTemplateId) });
    const nextDay = next.days.find((d) => d.id === dayId);
    for (const [templateId, tempId] of Object.entries(op.tempWarmupIds ?? {})) {
      const real = nextDay?.warmups.find((w) => w.warmupTemplateId === templateId);
      if (real) res.idMap.set(tempId, real.id);
    }
    return next;
  }
  if (op.type === 'addDay') {
    const prevDayIds = new Set(week.days.map((d) => d.id));
    const response = await api.addDay(op.title);
    const next = response.weeks.find((w) => w.id === week.id) ?? week;
    const created = next.days.find((d) => !prevDayIds.has(d.id)) ?? next.days.at(-1);
    if (op.tempDayId && created) res.idMap.set(op.tempDayId, created.id);
    return next;
  }
  if (op.type === 'renameDay') {
    const response = await api.renameDay({ dayId: res.resolveId(op.dayId), title: op.title });
    return response.weeks.find((w) => w.id === week.id) ?? week;
  }
  if (op.type === 'removeDay') {
    const response = await api.removeDay(res.resolveId(op.dayId));
    return response.weeks.find((w) => w.id === week.id) ?? week;
  }
  if (op.type === 'saveNeats') {
    return api.saveNeats(
      op.neats.map((n) => ({
        description: n.description ?? '',
        ...(n.id && UUID_RE.test(n.id) ? { id: n.id } : {}),
        title: n.title,
      })),
    );
  }
  return execWarmupDetailOp(op, week, api, res);
}

async function execWarmupDetailOp(
  op: DraftOp,
  week: RoutineEditorWeek,
  api: WeekDraftApi,
  res: Resolver,
): Promise<RoutineEditorWeek | null> {
  if (op.type === 'addWarmupItem') {
    const ref = res.resolveWarmupRef(op.ref);
    const prevIds = new Set(
      week.days
        .find((d) => d.id === ref.dayId)
        ?.warmups.find((w) => w.id === ref.warmupId)
        ?.items.map((i) => i.id) ?? [],
    );
    const next = await api.addWarmupItem({ item: op.item, ref });
    const created = next.days
      .find((d) => d.id === ref.dayId)
      ?.warmups.find((w) => w.id === ref.warmupId)
      ?.items.find((i) => !prevIds.has(i.id));
    if (op.tempId && created) res.idMap.set(op.tempId, created.id);
    return next;
  }
  if (op.type === 'updateWarmupItem') return api.updateWarmupItem({ meta: op.meta, ref: res.resolveWarmupItemRef(op.ref) });
  if (op.type === 'replaceWarmupItem') {
    return api.replaceWarmupItem({
      displayName: op.displayName,
      libraryId: op.libraryId,
      ref: res.resolveWarmupItemRef(op.ref),
    });
  }
  if (op.type === 'removeWarmupItem') return api.removeWarmupItem(res.resolveWarmupItemRef(op.ref));
  if (op.type === 'addWarmupSet') return api.addWarmupSet(res.resolveWarmupItemRef(op.ref));
  if (op.type === 'removeWarmupSet') {
    return api.removeWarmupSet({ ref: res.resolveWarmupItemRef(op.ref), setId: res.resolveWarmupSetId(op.setId) });
  }
  if (op.type === 'patchWarmupSet') {
    return api.patchWarmupSet({
      patch: op.patch,
      ref: res.resolveWarmupItemRef(op.ref),
      setId: res.resolveWarmupSetId(op.setId),
    });
  }
  return null;
}

export async function applyWeekDraft(draft: WeekDraft, api: WeekDraftApi): Promise<RoutineEditorWeek> {
  let serverWeek = draft.base;
  const resolver = createResolver();
  for (const op of draft.ops) {
    const next =
      (await execItemOp(op, serverWeek, api, resolver)) ??
      (await execCreationOp(op, serverWeek, api, resolver)) ??
      (await execWeekAndWarmupOp(op, serverWeek, api, resolver));
    if (next) serverWeek = next;
  }
  return serverWeek;
}
