import type { SessionItem } from '../../data/hooks/useTodaySession';
import { getSetCount, setWasLogged } from './active-exercise.helpers';

export type RunStep = {
  item: SessionItem;
  key: string;
  position: number;
  round: number;
  setIndex: number;
};

export type RunRound = { round: number; steps: RunStep[] };

export type StepResolver = (step: RunStep) => boolean;

const RUNNABLE_TYPES = new Set<SessionItem['type']>(['strength', 'plio', 'mobility', 'isometric']);

export function isRunnableItem(item: SessionItem): boolean {
  return RUNNABLE_TYPES.has(item.type);
}

/** A block runs by rounds only when every exercise is made of plain sets. */
export function canRunGroup(group: SessionItem[]): boolean {
  return group.length >= 2 && group.every(isRunnableItem);
}

export function stepKey(item: SessionItem, setIndex: number): string {
  return `${item.id}:${setIndex}`;
}

export function buildRounds(group: SessionItem[]): RunRound[] {
  const total = Math.max(0, ...group.map(getSetCount));
  const rounds: RunRound[] = [];
  for (let round = 1; round <= total; round += 1) {
    const steps = group
      .filter((item) => getSetCount(item) >= round)
      .map((item, position) => ({ item, key: stepKey(item, round), position, round, setIndex: round }));
    rounds.push({ round, steps });
  }
  return rounds;
}

export function loggedResolver(): StepResolver {
  return (step) => setWasLogged(step.item, step.setIndex);
}

export function findOpenStep(rounds: RunRound[], resolved: StepResolver): RunStep | null {
  for (const round of rounds) {
    const open = round.steps.find((step) => !resolved(step));
    if (open) return open;
  }
  return null;
}

export function nextOpenStep(rounds: RunRound[], after: RunStep, resolved: StepResolver): RunStep | null {
  return findOpenStep(rounds, (step) => step.key === after.key || resolved(step));
}

export function isRoundResolved(round: RunRound, resolved: StepResolver): boolean {
  return round.steps.every(resolved);
}

export function currentRoundNumber(rounds: RunRound[], resolved: StepResolver): number {
  const open = findOpenStep(rounds, resolved);
  return open ? open.round : rounds.length;
}

export function hasStartedBlock(group: SessionItem[]): boolean {
  return group.some((item) => Array.from({ length: getSetCount(item) }, (_, i) => i + 1).some((i) => setWasLogged(item, i)));
}
