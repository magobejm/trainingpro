import { blockLoggedBySet, loggedBlocks, matchBlockLogs } from '../../src/modules/client-routines/client-routine-block-logs';

describe('client routine block logs', () => {
  const session = {
    cardioBlocks: [
      {
        displayName: 'Rodar',
        intervalLogs: [{ avgHeartRate: 140, distanceDoneMeters: 2000, durationSecondsDone: 600, intervalIndex: 1 }],
        sourceCardioMethodId: 'c1',
      },
    ],
    plioBlocks: [
      {
        displayName: 'Salto',
        logs: [
          { durationSecondsDone: 3, effortRpe: 7, repsDone: 5, restSecondsDone: 30, setIndex: 1, weightDoneKg: 10 },
          { repsDone: 6, setIndex: 2 },
        ],
        sourcePlioExerciseId: 'p1',
      },
    ],
    mobilityBlocks: [
      { displayName: 'Cadera', logs: [{ romDone: 'Completo', setIndex: 1 }], sourceMobilityExerciseId: 'm1' },
    ],
    sportBlocks: [{ displayName: 'Futbol', setLogs: [{ heartRateDone: 120, setIndex: 1 }], sourceSportId: 's1' }],
  };

  it('puts the first plio set logged by the app on the first prescribed set', () => {
    const logged = loggedBlocks(session);
    const [match] = matchBlockLogs('plio', [{ displayName: 'Salto', plioExerciseLibraryId: 'p1' }], logged);
    const sets = blockLoggedBySet([{ setIndex: 0 }, { setIndex: 1 }], match ?? null);
    expect(sets[0]).toMatchObject({ durationSeconds: 3, reps: 5, restSeconds: 30, rpe: 7, weightKg: 10 });
    expect(sets[1]).toMatchObject({ reps: 6 });
  });

  it('reads cardio intervals, mobility range and sport sets', () => {
    const logged = loggedBlocks(session);
    const cardio = matchBlockLogs('cardio', [{ cardioMethodLibraryId: 'c1', displayName: 'Rodar' }], logged)[0] ?? null;
    expect(blockLoggedBySet([{ setIndex: 0 }], cardio)[0]).toMatchObject({
      distanceMeters: 2000,
      durationSeconds: 600,
      heartRate: 140,
    });
    const mobility =
      matchBlockLogs('mobility', [{ displayName: 'Cadera', mobilityExerciseLibraryId: 'm1' }], logged)[0] ?? null;
    expect(blockLoggedBySet([{ setIndex: 0 }], mobility)[0]?.rom).toBe('Completo');
    const sport = matchBlockLogs('sport', [{ displayName: 'Futbol', sportLibraryId: 's1' }], logged)[0] ?? null;
    expect(blockLoggedBySet([{ setIndex: 0 }], sport)[0]?.heartRate).toBe(120);
  });

  it('leaves a block nobody logged empty', () => {
    expect(blockLoggedBySet([{ setIndex: 0 }], null)).toEqual([null]);
  });
});
