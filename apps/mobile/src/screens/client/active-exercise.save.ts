import type { EnqueueResult } from '../../data/hooks/useSessionDraft';
import { getActiveUnits } from '../../store/client-preferences.store';
import { METRIC_UNITS, type UnitPreferences } from '../../utils/units';
import {
  buildClearPayload,
  buildLogPayload,
  readActualValue,
  readLoggedRestSeconds,
  resolveSetSave,
  setWasLogged,
  type LogPayload,
  type SetFieldKey,
  type SetRowState,
} from './active-exercise.helpers';
import type { SessionItem } from '../../data/hooks/useTodaySession';

const FIELD_KEYS: SetFieldKey[] = [
  'distance',
  'duration',
  'fcMaxPct',
  'fcReservePct',
  'heartRate',
  'reps',
  'rest',
  'rir',
  'rom',
  'rpe',
  'weight',
];

export type SaveOutcome = 'failed' | 'pending' | 'skipped' | 'synced';

export function loggedDraft(item: SessionItem, setIndex: number, units: UnitPreferences = getActiveUnits()): SetRowState {
  return FIELD_KEYS.reduce((row, key) => {
    row[key] = readActualValue(item, setIndex, key, units);
    return row;
  }, emptyDraft());
}

export function setDraftMatchesLogged(
  item: SessionItem,
  setIndex: number,
  values: SetRowState,
  restSecondsDone?: number,
  units: UnitPreferences = getActiveUnits(),
): boolean {
  if (!setWasLogged(item, setIndex)) return false;
  const loggedRest = readLoggedRestSeconds(item, setIndex);
  const logged = buildLogPayload(item, setIndex, loggedDraft(item, setIndex, METRIC_UNITS), loggedRest, METRIC_UNITS);
  const next = buildLogPayload(item, setIndex, values, restSecondsDone ?? loggedRest, units);
  return canonical(logged) === canonical(next);
}

export function dirtySetIndexes(
  item: SessionItem,
  drafts: Record<number, SetRowState | undefined>,
  setCount: number,
  restBySet: Record<number, number> = {},
  units: UnitPreferences = getActiveUnits(),
): number[] {
  const dirty: number[] = [];
  for (let setIndex = 1; setIndex <= setCount; setIndex += 1) {
    const values = drafts[setIndex];
    if (!values || !setNeedsSave(item, setIndex, values, restBySet[setIndex], units)) continue;
    dirty.push(setIndex);
  }
  return dirty;
}

export function claimSetSave(inFlight: Set<number>, setIndex: number): boolean {
  if (inFlight.has(setIndex)) return false;
  inFlight.add(setIndex);
  return true;
}

export function saveNoticeKey(outcomes: SaveOutcome[]): null | string {
  if (outcomes.includes('failed')) return null;
  if (outcomes.includes('pending')) return 'mobile.client.sync.savedOffline';
  if (outcomes.includes('synced')) return 'mobile.client.session.setSaved';
  if (outcomes.length > 0) return 'mobile.client.session.nothingToSave';
  return null;
}

export async function persistOneSet(
  inFlight: Set<number>,
  item: SessionItem,
  setIndex: number,
  values: SetRowState | undefined,
  restSecondsDone: number | undefined,
  send: (body: LogPayload) => Promise<EnqueueResult | 'missing' | void> | void,
  units: UnitPreferences = getActiveUnits(),
): Promise<SaveOutcome> {
  if (!values || !claimSetSave(inFlight, setIndex)) return 'skipped';
  try {
    if (!setNeedsSave(item, setIndex, values, restSecondsDone, units)) return 'skipped';
    const payload = buildLogPayload(item, setIndex, values, restSecondsDone, units);
    const action = resolveSetSave(payload, setWasLogged(item, setIndex));
    const body = action === 'delete' ? buildClearPayload(item, setIndex) : payload;
    if (!body) return 'skipped';
    return outcomeFromEnqueue(await send(body));
  } catch {
    return 'failed';
  } finally {
    inFlight.delete(setIndex);
  }
}

export function outcomeFromEnqueue(result: EnqueueResult | 'missing' | void): SaveOutcome {
  if (result === 'pending') return 'pending';
  if (result === 'synced') return 'synced';
  if (result === 'conflict') return 'failed';
  return 'skipped';
}

export type SaveButtonPhase = 'idle' | 'saved' | 'saving';

export function saveButtonPhase(input: { busy: boolean; clean: boolean; failed: boolean }): SaveButtonPhase {
  if (input.busy) return 'saving';
  if (input.failed || !input.clean) return 'idle';
  return 'saved';
}

export function saveErrorKey(outcome: SaveOutcome): string | null {
  return outcome === 'failed' ? 'mobile.client.session.saveSetError' : null;
}

export function saveButtonKey(phase: SaveButtonPhase): string {
  if (phase === 'saving') return 'mobile.client.session.savingSet';
  if (phase === 'saved') return 'mobile.client.session.setSaved';
  return 'mobile.client.session.saveSet';
}

export function nextFailedSets(current: ReadonlySet<number>, setIndex: number, outcome: SaveOutcome): ReadonlySet<number> {
  const next = new Set(current);
  if (outcome === 'failed') next.add(setIndex);
  else if (outcome !== 'skipped') next.delete(setIndex);
  return next;
}

function setNeedsSave(
  item: SessionItem,
  setIndex: number,
  values: SetRowState,
  restSecondsDone: number | undefined,
  units: UnitPreferences,
): boolean {
  if (setDraftMatchesLogged(item, setIndex, values, restSecondsDone, units)) return false;
  const payload = buildLogPayload(item, setIndex, values, restSecondsDone, units);
  return resolveSetSave(payload, setWasLogged(item, setIndex)) !== 'skip';
}

function canonical(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return 'null';
  const entries = Object.entries(payload as Record<string, unknown>).sort(([left], [right]) => left.localeCompare(right));
  return JSON.stringify(entries);
}

function emptyDraft(): SetRowState {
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
  };
}
