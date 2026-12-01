import type { SessionItem } from '../../../data/hooks/useTodaySession';
import type { StoredRest } from '../../../store/session-timers.store';
import { finishDayWithPendingRest, pendingRestRecord, restLogForDayFinish } from '../day-finish-rest';

const now = 1_700_000_000_000;

function runningRest(elapsedSeconds: number, totalSeconds = 90): StoredRest {
  return {
    endAt: now + (totalSeconds - elapsedSeconds) * 1000,
    expanded: false,
    lastSeenAt: now,
    seconds: totalSeconds,
    setKey: 'exercise-1:2',
  };
}

const loggedExercise = {
  type: 'strength',
  id: 'exercise-1',
  lockedFields: [],
  logs: [
    {
      effortRir: 2,
      effortRpe: 8,
      repsDone: 8,
      restSecondsDone: null,
      sessionItemId: 'exercise-1',
      setIndex: 2,
      weightDoneKg: 60,
    },
  ],
  plannedSets: [],
} as unknown as SessionItem;

describe('pending rest when the day finishes', () => {
  it('stores the seconds already elapsed, including zero and the full rest', () => {
    expect(pendingRestRecord(null, now)).toBeNull();
    expect(pendingRestRecord(runningRest(50), now)).toEqual({
      itemId: 'exercise-1',
      restSecondsDone: 50,
      setIndex: 2,
      setKey: 'exercise-1:2',
    });
    expect(pendingRestRecord(runningRest(0), now)?.restSecondsDone).toBe(0);
    expect(pendingRestRecord(runningRest(90), now)?.restSecondsDone).toBe(90);
  });

  it('builds the set log with the elapsed rest before the session closes', () => {
    expect(restLogForDayFinish([loggedExercise], runningRest(50), now)).toEqual({
      effortRir: 2,
      effortRpe: 8,
      repsDone: 8,
      restSecondsDone: 50,
      sessionItemId: 'exercise-1',
      setIndex: 2,
      weightDoneKg: 60,
    });
    expect(restLogForDayFinish([loggedExercise], null, now)).toBeNull();
  });

  it('records that rest, finishes the session and then clears the timer', async () => {
    const steps: string[] = [];
    const result = await finishDayWithPendingRest({
      clearTimers: () => steps.push('clear'),
      finish: async () => {
        steps.push('finish');
        return 'synced';
      },
      items: [loggedExercise],
      now,
      rest: runningRest(50),
      save: async (payload) => {
        steps.push(`save:${payload.restSecondsDone}`);
        return 'synced';
      },
    });
    expect(result).toEqual({ outcome: 'synced', status: 'finished' });
    expect(steps).toEqual(['save:50', 'finish', 'clear']);
  });

  it('keeps the session open when the pending rest cannot be saved', async () => {
    const steps: string[] = [];
    const result = await finishDayWithPendingRest({
      clearTimers: () => steps.push('clear'),
      finish: async () => {
        steps.push('finish');
        return 'synced';
      },
      items: [loggedExercise],
      now,
      rest: runningRest(50),
      save: async () => {
        steps.push('save');
        return 'conflict';
      },
    });
    expect(result).toEqual({ status: 'rest-failed' });
    expect(steps).toEqual(['save']);
  });
});
