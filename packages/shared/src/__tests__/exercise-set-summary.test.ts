import { summarizeExerciseSets } from '../client-plan/routine-sets';
import type { ClientRoutineExercise } from '../client-plan/types';

function exercise(overrides: Partial<ClientRoutineExercise>): ClientRoutineExercise {
  return { sets: [], setsPlanned: null, type: 'strength', ...overrides } as unknown as ClientRoutineExercise;
}

describe('summarizeExerciseSets', () => {
  it('uses the planned sets when the table is empty', () => {
    expect(summarizeExerciseSets(exercise({ setsPlanned: 1 })).setCount).toBe(1);
  });

  it('reads reps and the heaviest weight from the sets', () => {
    const summary = summarizeExerciseSets(
      exercise({
        sets: [
          { reps: 8, setIndex: 1, weightKg: 40 },
          { reps: 8, setIndex: 2, weightKg: 45 },
        ] as ClientRoutineExercise['sets'],
      }),
    );
    expect(summary).toMatchObject({ setCount: 2, weightKg: 45 });
  });

  it('reports no sets for a block without series', () => {
    expect(summarizeExerciseSets(exercise({})).setCount).toBe(0);
  });
});
