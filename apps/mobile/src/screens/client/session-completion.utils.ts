import { formatClock } from '@trainerpro/shared';
import type { SessionItem } from '../../data/hooks/useTodaySession';

function plannedSetCount(item: SessionItem): number {
  switch (item.type) {
    case 'strength':
    case 'isometric':
      return item.setsPlanned ?? 0;
    case 'plio':
    case 'mobility':
    case 'cardio':
      return item.roundsPlanned;
    case 'sport':
      return item.plannedSets.length || 1;
    default:
      return 0;
  }
}

function loggedSetIndexes(item: SessionItem): Set<number> {
  switch (item.type) {
    case 'strength':
    case 'plio':
    case 'mobility':
    case 'isometric':
      return new Set(item.logs.map((entry) => entry.setIndex));
    case 'cardio':
      return new Set(item.intervalLogs.map((entry) => entry.intervalIndex));
    case 'sport':
      return new Set((item.setLogs ?? []).map((entry) => entry.setIndex));
    default:
      return new Set();
  }
}

export function countSessionItemProgress(item: SessionItem): { done: number; total: number } {
  const total = plannedSetCount(item);
  if (total <= 0) return { done: 0, total: 0 };
  const logged = loggedSetIndexes(item);
  let done = 0;
  for (let setIndex = 1; setIndex <= total; setIndex += 1) {
    if (logged.has(setIndex)) done += 1;
  }
  return { done, total };
}

export function isSessionItemComplete(item: SessionItem): boolean {
  const total = plannedSetCount(item);
  if (total <= 0) {
    return false;
  }
  const logged = loggedSetIndexes(item);
  for (let setIndex = 1; setIndex <= total; setIndex += 1) {
    if (!logged.has(setIndex)) {
      return false;
    }
  }
  return true;
}

export function isListedExerciseDone(item: SessionItem, finishedIds: ReadonlySet<string> | undefined): boolean {
  return Boolean(finishedIds?.has(item.id)) || isSessionItemComplete(item);
}

export function formatRestLabel(seconds: number): string {
  return formatClock(Math.max(0, seconds));
}
