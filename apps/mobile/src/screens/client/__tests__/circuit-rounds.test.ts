import type { SessionItem, StrengthSessionItem } from '../../../data/hooks/useTodaySession';
import {
  buildRounds,
  canRunGroup,
  currentRoundNumber,
  findOpenStep,
  hasStartedBlock,
  isRoundResolved,
  loggedResolver,
  nextOpenStep,
} from '../circuit-rounds';

function strength(id: string, sets: number, logged: number[] = []): StrengthSessionItem {
  return {
    coachInstructions: null,
    displayName: id,
    groupId: 'g1',
    groupType: 'CIRCUIT',
    id,
    lockedFields: [],
    logs: logged.map((setIndex) => ({
      effortRir: null,
      effortRpe: null,
      repsDone: 10,
      restSecondsDone: null,
      sessionItemId: id,
      setIndex,
      weightDoneKg: 20,
    })),
    notes: null,
    plannedSets: [],
    repsMax: 10,
    repsMin: 10,
    restSeconds: 30,
    setsPlanned: sets,
    sortOrder: 1,
    sourceExerciseId: null,
    targetRir: null,
    targetRpe: null,
    type: 'strength',
    weightRangeMaxKg: 20,
    weightRangeMinKg: 20,
    youtubeUrl: null,
  };
}

describe('circuit-rounds', () => {
  it('orders steps by round: set 1 of every exercise before set 2', () => {
    const rounds = buildRounds([strength('a', 2), strength('b', 2), strength('c', 2)]);
    expect(rounds.map((round) => round.steps.map((step) => step.key))).toEqual([
      ['a:1', 'b:1', 'c:1'],
      ['a:2', 'b:2', 'c:2'],
    ]);
  });

  it('drops exercises with fewer sets from the last rounds', () => {
    const rounds = buildRounds([strength('a', 3), strength('b', 1)]);
    expect(rounds.map((round) => round.steps.map((step) => step.key))).toEqual([['a:1', 'b:1'], ['a:2'], ['a:3']]);
  });

  it('resumes at the first set without a log', () => {
    const group = [strength('a', 2, [1]), strength('b', 2, [1]), strength('c', 2, [])];
    const rounds = buildRounds(group);
    expect(findOpenStep(rounds, loggedResolver())?.key).toBe('c:1');
    expect(currentRoundNumber(rounds, loggedResolver())).toBe(1);
  });

  it('moves to the next round once every step of a round is logged', () => {
    const group = [strength('a', 2, [1]), strength('b', 2, [1])];
    const rounds = buildRounds(group);
    expect(isRoundResolved(rounds[0]!, loggedResolver())).toBe(true);
    expect(findOpenStep(rounds, loggedResolver())?.key).toBe('a:2');
    expect(currentRoundNumber(rounds, loggedResolver())).toBe(2);
  });

  it('finds the step after the one just done and reports the end', () => {
    const group = [strength('a', 1), strength('b', 1)];
    const rounds = buildRounds(group);
    const first = rounds[0]!.steps[0]!;
    const second = rounds[0]!.steps[1]!;
    expect(nextOpenStep(rounds, first, loggedResolver())?.key).toBe('b:1');
    expect(nextOpenStep(rounds, second, (step) => step.key === first.key)).toBeNull();
  });

  it('reports everything logged as finished', () => {
    const group = [strength('a', 1, [1]), strength('b', 1, [1])];
    const rounds = buildRounds(group);
    expect(findOpenStep(rounds, loggedResolver())).toBeNull();
    expect(currentRoundNumber(rounds, loggedResolver())).toBe(1);
  });

  it('only runs groups of plain sets with at least two exercises', () => {
    const cardio = { ...strength('c', 1), type: 'cardio' } as unknown as SessionItem;
    expect(canRunGroup([strength('a', 1), strength('b', 1)])).toBe(true);
    expect(canRunGroup([strength('a', 1)])).toBe(false);
    expect(canRunGroup([strength('a', 1), cardio])).toBe(false);
  });

  it('detects a block that already has logs', () => {
    expect(hasStartedBlock([strength('a', 2), strength('b', 2)])).toBe(false);
    expect(hasStartedBlock([strength('a', 2, [1]), strength('b', 2)])).toBe(true);
  });
});
