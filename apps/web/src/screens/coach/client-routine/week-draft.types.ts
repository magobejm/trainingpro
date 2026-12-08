import type { RoutineEditorItemKind, RoutineEditorItemMeta, RoutineEditorWeek } from '@trainerpro/shared';

export type ItemRef = { id: string; kind: RoutineEditorItemKind };
export type WarmupRef = { dayId: string; warmupId: string };
export type WarmupItemRef = WarmupRef & { itemId: string };
export type BlockKind = Exclude<RoutineEditorItemKind, 'exercise'>;
export type NeatDraftInput = { description?: string; id?: string; title: string };
export type WarmupPick = { name: string; warmupTemplateId: string };

export type DraftOp =
  | { patch: Record<string, unknown>; ref: ItemRef; setId: string; type: 'patchSet' }
  | { meta: RoutineEditorItemMeta; ref: ItemRef; type: 'updateMeta' }
  | { dayId: string; ref: ItemRef; toIndex: number; type: 'moveItem' }
  | { ref: ItemRef; tempSetId?: string; type: 'addSet' }
  | { ref: ItemRef; setId: string; type: 'removeSet' }
  | {
      dayId: string;
      displayName: string;
      exerciseLibraryId: string;
      setsCount: number;
      tempId?: string;
      tempSetIds?: string[];
      type: 'addExercise';
    }
  | {
      block: { displayName: string; kind: BlockKind; libraryId: string };
      dayId: string;
      tempId?: string;
      tempSetIds?: string[];
      type: 'addBlock';
    }
  | { displayName: string; libraryId: string; ref: ItemRef; type: 'replaceItem' }
  | { ref: ItemRef; tempId?: string; tempSetIds?: string[]; type: 'duplicateItem' }
  | { ref: ItemRef; type: 'removeItem' }
  | {
      dayId: string;
      items: ItemRef[];
      tempItems?: Array<{ tempId: string; tempSetIds: string[] }>;
      type: 'pasteItems';
    }
  | { dayId: string; groupType: 'CIRCUIT' | 'SUPERSET' | null; items: ItemRef[]; type: 'setGroup' }
  | { dayId: string; tempWarmupIds?: Record<string, string>; type: 'setWarmups'; warmups: WarmupPick[] }
  | {
      item: { displayName: string; kind: RoutineEditorItemKind; libraryId: string };
      ref: WarmupRef;
      tempId?: string;
      type: 'addWarmupItem';
    }
  | { meta: RoutineEditorItemMeta; ref: WarmupItemRef; type: 'updateWarmupItem' }
  | { displayName: string; libraryId: string; ref: WarmupItemRef; type: 'replaceWarmupItem' }
  | { ref: WarmupItemRef; type: 'removeWarmupItem' }
  | { ref: WarmupItemRef; type: 'addWarmupSet' }
  | { ref: WarmupItemRef; setId: string; type: 'removeWarmupSet' }
  | { patch: Record<string, unknown>; ref: WarmupItemRef; setId: string; type: 'patchWarmupSet' }
  | { tempDayId?: string; title: string; type: 'addDay' }
  | { dayId: string; title: string; type: 'renameDay' }
  | { dayId: string; type: 'removeDay' }
  | { neats: NeatDraftInput[]; type: 'saveNeats' };

export type WeekDraft = {
  base: RoutineEditorWeek;
  current: RoutineEditorWeek;
  nextId: number;
  ops: DraftOp[];
};
