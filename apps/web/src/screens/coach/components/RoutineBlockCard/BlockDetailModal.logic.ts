import type { DraftBlock } from '../../RoutinePlanner.types';
import type { UnifiedExerciseItem } from '../../../../data/hooks/useUnifiedLibraryQuery';

const BASE_CATEGORY_MAP: Record<string, string> = {
  strength: 'muscleGroups',
  cardio: 'cardioMethodTypes',
  isometric: 'isometricTypes',
  plio: 'plioTypes',
  mobility: 'mobilityTypes',
  sport: 'sportTypes',
};

export function toBaseCategory(type: DraftBlock['type']): string {
  return BASE_CATEGORY_MAP[type] ?? 'muscleGroups';
}

export function normalizeBlockLookup(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function matchUnifiedExercise(
  items: UnifiedExerciseItem[],
  block: Pick<DraftBlock, 'displayName' | 'libraryId'>,
): UnifiedExerciseItem | null {
  if (block.libraryId) {
    const byId = items.find((item) => item.id === block.libraryId);
    if (byId) return byId;
  }
  const target = normalizeBlockLookup(block.displayName);
  if (!target) return null;
  const exact = items.find((item) => normalizeBlockLookup(item.name) === target);
  if (exact) return exact;
  return null;
}
