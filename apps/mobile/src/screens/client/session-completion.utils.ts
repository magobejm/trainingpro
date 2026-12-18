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

/** Green day-deck dot: explicit finish, not a set saved and left behind. */
export function isExerciseDotDone(item: SessionItem, finishedIds: ReadonlySet<string> | undefined): boolean {
  return typeof item.completionOrder === 'number' || Boolean(finishedIds?.has(item.id));
}

/** Planned sets already logged, plus indexes saved in the same finish action. */
export function exerciseSetsCovered(item: SessionItem, extraLogged: readonly number[] = []): boolean {
  const total = plannedSetCount(item);
  if (total <= 0) return false;
  const logged = loggedSetIndexes(item);
  for (const setIndex of extraLogged) logged.add(setIndex);
  for (let setIndex = 1; setIndex <= total; setIndex += 1) {
    if (!logged.has(setIndex)) return false;
  }
  return true;
}

export function remainingSessionWork(items: readonly SessionItem[]): { exercises: number; sets: number } {
  let exercises = 0;
  let sets = 0;
  for (const item of items) {
    const progress = countSessionItemProgress(item);
    const missing = Math.max(0, progress.total - progress.done);
    if (missing <= 0) continue;
    exercises += 1;
    sets += missing;
  }
  return { exercises, sets };
}

export function finishDayRemainderMessage(
  translate: (key: string, options?: Record<string, unknown>) => string,
  items: readonly SessionItem[],
): string {
  const work = remainingSessionWork(items);
  if (work.sets <= 0) return '';
  const exercisesLabel = translate(
    work.exercises === 1 ? 'mobile.client.session.finishDayExercise_one' : 'mobile.client.session.finishDayExercise_other',
  );
  return translate(
    work.sets === 1 ? 'mobile.client.session.finishDayRemaining_one' : 'mobile.client.session.finishDayRemaining_other',
    { exercises: work.exercises, exercisesLabel, sets: work.sets },
  );
}

export function formatRestLabel(seconds: number): string {
  return formatClock(Math.max(0, seconds));
}
