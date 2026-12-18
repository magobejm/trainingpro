/* eslint-disable max-lines-per-function */
import type { SportSessionItem, StrengthSessionItem } from '../../../data/hooks/useTodaySession';
import {
  countSessionItemProgress,
  exerciseSetsCovered,
  finishDayRemainderMessage,
  formatRestLabel,
  isExerciseDotDone,
  isListedExerciseDone,
  isSessionItemComplete,
  remainingSessionWork,
} from '../session-completion.utils';

describe('session-completion.utils', () => {
  const strengthComplete: StrengthSessionItem = {
    type: 'strength',
    coachInstructions: null,
    groupId: null,
    groupType: null,
    id: 's1',
    displayName: 'Press',
    lockedFields: [],
    youtubeUrl: null,
    logs: [
      {
        effortRir: 2,
        effortRpe: 8,
        repsDone: 8,
        restSecondsDone: null,
        sessionItemId: 's1',
        setIndex: 1,
        weightDoneKg: 60,
      },
    ],
    notes: null,
    plannedSets: [],
    repsMax: 8,
    repsMin: 8,
    restSeconds: 90,
    setsPlanned: 1,
    sortOrder: 1,
    sourceExerciseId: null,
    targetRir: 2,
    targetRpe: 8,
    weightRangeMaxKg: 60,
    weightRangeMinKg: 60,
  };

  it('detects completed strength items', () => {
    expect(isSessionItemComplete(strengthComplete)).toBe(true);
    expect(isSessionItemComplete({ ...strengthComplete, logs: [], setsPlanned: 2 })).toBe(false);
  });

  it('requires unique set indexes for strength completion', () => {
    expect(
      isSessionItemComplete({
        ...strengthComplete,
        logs: [
          { ...strengthComplete.logs[0]!, setIndex: 1 },
          { ...strengthComplete.logs[0]!, setIndex: 1 },
        ],
        setsPlanned: 2,
      }),
    ).toBe(false);
    expect(
      isSessionItemComplete({
        ...strengthComplete,
        logs: [
          { ...strengthComplete.logs[0]!, setIndex: 1 },
          { ...strengthComplete.logs[0]!, setIndex: 2 },
        ],
        setsPlanned: 2,
      }),
    ).toBe(true);
  });

  it('shows the done badge when the client finishes the exercise from the list', () => {
    const unfinished = { ...strengthComplete, logs: [], setsPlanned: 3 };
    expect(isListedExerciseDone(unfinished, undefined)).toBe(false);
    expect(isListedExerciseDone(unfinished, new Set())).toBe(false);
    expect(isListedExerciseDone(unfinished, new Set(['other']))).toBe(false);
    expect(isListedExerciseDone(unfinished, new Set(['s1']))).toBe(true);
    expect(isListedExerciseDone(strengthComplete, new Set())).toBe(true);
    const partial = {
      ...strengthComplete,
      logs: [{ ...strengthComplete.logs[0]!, setIndex: 1 }],
      setsPlanned: 3,
    };
    expect(isExerciseDotDone(partial, new Set())).toBe(false);
    expect(isExerciseDotDone(partial, new Set(['s1']))).toBe(true);
    expect(isExerciseDotDone({ ...partial, completionOrder: 2 }, new Set())).toBe(true);
    expect(exerciseSetsCovered(partial, [])).toBe(false);
    expect(exerciseSetsCovered(partial, [2, 3])).toBe(true);
    expect(exerciseSetsCovered(strengthComplete, [])).toBe(true);
    expect(remainingSessionWork([partial, { ...strengthComplete, id: 's2', logs: [], setsPlanned: 2 }])).toEqual({
      exercises: 2,
      sets: 4,
    });
    expect(remainingSessionWork([strengthComplete])).toEqual({ exercises: 0, sets: 0 });
    const translate = (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${JSON.stringify(options)}` : key;
    expect(finishDayRemainderMessage(translate, [strengthComplete])).toBe('');
    expect(
      finishDayRemainderMessage(translate, [partial, { ...strengthComplete, id: 's2', logs: [], setsPlanned: 2 }]),
    ).toBe(
      'mobile.client.session.finishDayRemaining_other:{"exercises":2,"exercisesLabel":"mobile.client.session.finishDayExercise_other","sets":4}',
    );
    expect(countSessionItemProgress(unfinished)).toEqual({ done: 0, total: 3 });
    expect(
      countSessionItemProgress({
        ...strengthComplete,
        logs: [{ ...strengthComplete.logs[0]!, setIndex: 1 }],
        setsPlanned: 3,
      }),
    ).toEqual({ done: 1, total: 3 });
  });

  it('formats rest labels in hours, minutes and seconds, never years', () => {
    expect(formatRestLabel(13)).toBe('13 s');
    expect(formatRestLabel(45)).toBe('45 s');
    expect(formatRestLabel(90)).toBe('1 min 30 s');
    expect(formatRestLabel(120)).toBe('2 min 0 s');
    expect(formatRestLabel(3930)).toBe('1 h 5 min 30 s');
    expect(formatRestLabel(90)).not.toMatch(/año/i);
  });

  it('counts sport completion from per-set logs', () => {
    const sport: SportSessionItem = {
      type: 'sport',
      coachInstructions: null,
      groupId: null,
      groupType: null,
      id: 'sp1',
      displayName: 'Fútbol',
      lockedFields: [],
      youtubeUrl: null,
      durationMinutes: 20,
      log: null,
      notes: null,
      plannedSets: [
        { advancedTechnique: null, note: null, setIndex: 1 },
        { advancedTechnique: null, note: null, setIndex: 2 },
      ],
      setLogs: [
        {
          durationSecondsDone: 90,
          effortRir: null,
          effortRpe: 7,
          heartRateDone: null,
          hrMaxPctDone: null,
          hrReservePctDone: null,
          repsDone: 10,
          restSecondsDone: null,
          romDone: null,
          sessionSportBlockId: 'sp1',
          setIndex: 1,
          weightDoneKg: null,
        },
      ],
      sortOrder: 1,
      targetRpe: 7,
    };
    expect(isSessionItemComplete(sport)).toBe(false);
    expect(
      isSessionItemComplete({
        ...sport,
        setLogs: [
          { ...sport.setLogs[0]!, setIndex: 1 },
          { ...sport.setLogs[0]!, setIndex: 2 },
        ],
      }),
    ).toBe(true);
  });
});
