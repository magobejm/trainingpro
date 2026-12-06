import type { ExerciseHistoryEntry } from '@trainerpro/shared';
import type { SessionItem } from '../../../data/hooks/useTodaySession';
import type { StoredRest } from '../../../store/session-timers.store';
import { METRIC_UNITS, type UnitPreferences } from '../../../utils/units';
import { reconcileSetDrafts } from '../active-exercise.draft';
import {
  buildLogPayload,
  getSetColumns,
  readActualValue,
  readTargetValue,
  type SetRowState,
} from '../active-exercise.helpers';
import { loggedDraft, setDraftMatchesLogged } from '../active-exercise.save';
import { restLogForDayFinish } from '../day-finish-rest';
import { sanitizeSessionNumber } from '../session-number-input';
import { historyDraft, targetDraft } from '../set-copy';

const IMPERIAL: UnitPreferences = { distanceUnit: 'mi', weightUnit: 'lb' };

function emptyDraft(overrides: Partial<SetRowState> = {}): SetRowState {
  return {
    distance: '',
    duration: '',
    fcMaxPct: '',
    fcReservePct: '',
    heartRate: '',
    reps: '',
    rest: '',
    rir: '',
    rom: '',
    rpe: '',
    weight: '',
    ...overrides,
  };
}

describe('active exercise imperial unit conversion', () => {
  const strength = {
    id: 'squat-1',
    lockedFields: [],
    logs: [{ effortRir: 2, effortRpe: 8, repsDone: 8, setIndex: 1, weightDoneKg: 60 }],
    plannedSets: [{ reps: 8, rir: 2, rpe: 8, setIndex: 1, weightKg: 60 }],
    setsPlanned: 2,
    type: 'strength',
  } as unknown as SessionItem;

  const cardio = {
    id: 'run-1',
    intervalLogs: [{ distanceDoneMeters: 5000, durationSecondsDone: 1500, effortRpe: 7, intervalIndex: 1 }],
    lockedFields: ['fcReservePct'],
    plannedSets: [{ distanceMeters: 5000, durationSeconds: 1500, setIndex: 1 }],
    roundsPlanned: 2,
    targetDistanceMeters: 5000,
    type: 'cardio',
  } as unknown as SessionItem;

  it('uses imperial column labels when lb/mi are active and keeps metric labels in kg/km', () => {
    expect(getSetColumns(strength, METRIC_UNITS).find((col) => col.key === 'weight')?.labelKey).toBe(
      'mobile.client.history.weight',
    );
    expect(getSetColumns(strength, IMPERIAL).find((col) => col.key === 'weight')?.labelKey).toBe(
      'mobile.client.history.weightLb',
    );
    expect(getSetColumns(cardio, METRIC_UNITS).find((col) => col.key === 'distance')?.labelKey).toBe(
      'mobile.client.history.distanceKm',
    );
    expect(getSetColumns(cardio, IMPERIAL).find((col) => col.key === 'distance')?.labelKey).toBe(
      'mobile.client.history.distanceMi',
    );
  });

  it('displays planned targets and logged actuals in lb and mi', () => {
    expect(readTargetValue(strength, 1, 'weight', IMPERIAL)).toBe('132.3 lb');
    expect(readActualValue(strength, 1, 'weight', IMPERIAL)).toBe('132.28');
    expect(readTargetValue(cardio, 1, 'distance', IMPERIAL)).toBe('3.11 mi');
    expect(readActualValue(cardio, 1, 'distance', IMPERIAL)).toBe('3.1069');
  });

  it('converts user lb and mi input back to metric kg and meters for API payloads', () => {
    const strengthPayload = buildLogPayload(strength, 2, emptyDraft({ reps: '5', weight: '220.46' }), undefined, IMPERIAL);
    expect(strengthPayload).toMatchObject({ repsDone: 5, setIndex: 2, weightDoneKg: 100 });

    const cardioPayload = buildLogPayload(cardio, 2, emptyDraft({ distance: '3.1069', rpe: '7' }), undefined, IMPERIAL);
    expect(cardioPayload).toMatchObject({ distanceDoneMeters: 5000, effortRpe: 7, intervalIndex: 2 });
  });

  it('keeps locked weight/distance fields strictly metric without rounding drift', () => {
    const lockedCardio = { ...cardio, lockedFields: ['distanceMeters'] } as unknown as SessionItem;
    const payload = buildLogPayload(lockedCardio, 1, emptyDraft({ rpe: '8' }), undefined, IMPERIAL);
    expect(payload).toMatchObject({ distanceDoneMeters: 5000, effortRpe: 8 });
  });

  it('treats unchanged imperial logged drafts as clean (round-trip match)', () => {
    const strengthDraft = loggedDraft(strength, 1, IMPERIAL);
    expect(setDraftMatchesLogged(strength, 1, strengthDraft, undefined, IMPERIAL)).toBe(true);
    expect(setDraftMatchesLogged(strength, 1, { ...strengthDraft, weight: '135' }, undefined, IMPERIAL)).toBe(false);

    const cardioDraft = loggedDraft(cardio, 1, IMPERIAL);
    expect(setDraftMatchesLogged(cardio, 1, cardioDraft, undefined, IMPERIAL)).toBe(true);
  });

  it('copies target and history drafts in active display units', () => {
    expect(targetDraft(strength, 1, IMPERIAL)).toEqual({ reps: '8', rir: '2', rpe: '8', weight: '132.28' });
    expect(targetDraft(cardio, 1, IMPERIAL)).toMatchObject({ distance: '3.1069' });

    const historySet: ExerciseHistoryEntry['sets'][number] = {
      distanceDoneMeters: 5000,
      effortRpe: 8,
      itemId: 'prev',
      repsDone: 6,
      setIndex: 1,
      weightDoneKg: 100,
    };
    expect(historyDraft(strength, historySet, IMPERIAL)).toMatchObject({ reps: '6', rpe: '8', weight: '220.46' });
    expect(historyDraft(cardio, historySet, IMPERIAL)).toMatchObject({ distance: '3.1069', rpe: '8' });
  });

  it('converts dirty drafts when units toggle mid-edit and refreshes clean rows', () => {
    const drafts = {
      1: loggedDraft(strength, 1, METRIC_UNITS),
      2: emptyDraft({ reps: '5', weight: '100' }),
    };
    const next = reconcileSetDrafts(strength, strength, drafts, METRIC_UNITS, IMPERIAL);
    expect(next[1]?.weight).toBe('132.28');
    expect(next[2]?.weight).toBe('220.46');
    expect(next[2]?.reps).toBe('5');
  });

  it('preserves exact metric values when finishing a day with pending rest', () => {
    const now = 1_700_000_000_000;
    const rest: StoredRest = {
      endAt: now + 40_000,
      expanded: false,
      lastSeenAt: now,
      seconds: 90,
      setKey: 'squat-1:1',
    };
    const payload = restLogForDayFinish([strength], rest, now);
    expect(payload).toMatchObject({ restSecondsDone: 50, weightDoneKg: 60 });
  });

  it('allows imperial decimal precision when sanitizing weight and distance input', () => {
    expect(sanitizeSessionNumber('weight', '132.289', false, IMPERIAL)).toBe('132.28');
    expect(sanitizeSessionNumber('weight', '62.55', false, METRIC_UNITS)).toBe('62.5');
    expect(sanitizeSessionNumber('distance', '3.10695', false, IMPERIAL)).toBe('3.1069');
    expect(sanitizeSessionNumber('distance', '1.2509', false, METRIC_UNITS)).toBe('1.250');
  });
});
