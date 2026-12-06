import type { EnqueueResult } from '../../data/hooks/useSessionDraft';
import type { SessionItem } from '../../data/hooks/useTodaySession';
import { restItemId } from '../../features/timers/rest-shift';
import type { StoredRest } from '../../store/session-timers.store';
import { METRIC_UNITS } from '../../utils/units';
import { buildLogPayload, elapsedRestSeconds, setWasLogged, type LogPayload } from './active-exercise.helpers';
import { loggedDraft } from './active-exercise.save';

export type PendingRestRecord = {
  itemId: string;
  restSecondsDone: number;
  setIndex: number;
  setKey: string;
};

/** Descanso que hay que guardar antes de poder dar el día por terminado. */
export function pendingRestRecord(rest: StoredRest | null, now: number): PendingRestRecord | null {
  if (!rest) return null;
  const itemId = restItemId(rest.setKey);
  const setIndex = Number(rest.setKey.slice(rest.setKey.lastIndexOf(':') + 1));
  if (!itemId || !Number.isInteger(setIndex) || setIndex <= 0) return null;
  return {
    itemId,
    restSecondsDone: elapsedRestSeconds(rest.endAt, rest.seconds, now),
    setIndex,
    setKey: rest.setKey,
  };
}

export function restLogForDayFinish(items: readonly SessionItem[], rest: StoredRest | null, now: number): LogPayload | null {
  const record = pendingRestRecord(rest, now);
  if (!record) return null;
  const item = items.find((entry) => entry.id === record.itemId);
  if (!item || !setWasLogged(item, record.setIndex)) return null;
  return buildLogPayload(
    item,
    record.setIndex,
    loggedDraft(item, record.setIndex, METRIC_UNITS),
    record.restSecondsDone,
    METRIC_UNITS,
  );
}

export type DayFinishResult =
  | { outcome: EnqueueResult; status: 'finished' }
  | { status: 'finish-blocked' }
  | { status: 'rest-failed' };

type FinishDayInput = {
  clearTimers: () => void;
  finish: () => Promise<EnqueueResult | 'missing'>;
  items: readonly SessionItem[];
  now: number;
  rest: StoredRest | null;
  save: (payload: LogPayload) => Promise<EnqueueResult | 'missing' | void>;
};

export async function finishDayWithPendingRest(input: FinishDayInput): Promise<DayFinishResult> {
  const payload = restLogForDayFinish(input.items, input.rest, input.now);
  if (payload) {
    const saved = await input.save(payload);
    if (saved === 'conflict' || saved === 'missing') return { status: 'rest-failed' };
  }
  const outcome = await input.finish();
  if (outcome === 'conflict' || outcome === 'missing') return { status: 'finish-blocked' };
  input.clearTimers();
  return { outcome, status: 'finished' };
}
