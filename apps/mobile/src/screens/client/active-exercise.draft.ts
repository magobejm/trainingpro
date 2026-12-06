import { useEffect, useRef, useState } from 'react';
import type { SessionItem } from '../../data/hooks/useTodaySession';
import { getActiveUnits, useUnitPreferences } from '../../store/client-preferences.store';
import {
  displayDistanceToMeters,
  displayWeightToKg,
  kgToDisplayWeight,
  metersToDisplayDistance,
  type UnitPreferences,
} from '../../utils/units';
import { getSetCount, type SetFieldKey, type SetRowState } from './active-exercise.helpers';
import { loggedDraft } from './active-exercise.save';

export function useActiveSetDraft(item: SessionItem) {
  const units = useUnitPreferences();
  const setCount = getSetCount(item);
  const previousItem = useRef(item);
  const previousUnits = useRef(units);
  const [drafts, setDrafts] = useState(() => reconcileSetDrafts(item, item, {}, units, units));
  const [romSet, setRomSet] = useState<number | null>(null);

  useEffect(() => {
    const previous = previousItem.current;
    const prevUnits = previousUnits.current;
    setDrafts((current) => reconcileSetDrafts(previous, item, current, prevUnits, units));
    previousItem.current = item;
    previousUnits.current = units;
  }, [item, setCount, units]);

  useEffect(() => {
    setRomSet(null);
  }, [item.id]);

  const updateField = (setIndex: number, key: SetFieldKey, value: string) => {
    setDrafts((current) => ({
      ...current,
      [setIndex]: { ...(current[setIndex] ?? loggedDraft(item, setIndex, units)), [key]: value },
    }));
  };

  const replaceSet = (setIndex: number, values: Partial<SetRowState>) => {
    setDrafts((current) => ({
      ...current,
      [setIndex]: { ...(current[setIndex] ?? loggedDraft(item, setIndex, units)), ...values },
    }));
  };

  const saveRom = (value: string) => {
    if (romSet == null) return;
    setDrafts((current) => ({
      ...current,
      [romSet]: { ...(current[romSet] ?? loggedDraft(item, romSet, units)), rom: value },
    }));
    setRomSet(null);
  };

  return { drafts, replaceSet, romSet, saveRom, setCount, setRomSet, updateField };
}

export function reconcileSetDrafts(
  previous: SessionItem,
  item: SessionItem,
  drafts: Record<number, SetRowState>,
  previousUnits: UnitPreferences = getActiveUnits(),
  units: UnitPreferences = previousUnits,
): Record<number, SetRowState> {
  const next: Record<number, SetRowState> = {};
  for (let index = 1; index <= getSetCount(item); index += 1) {
    const draft = drafts[index];
    const before = loggedDraft(previous, index, previousUnits);
    const dirty = draft && Object.keys(before).some((key) => draft[key as SetFieldKey] !== before[key as SetFieldKey]);
    if (previous.id === item.id && dirty) {
      next[index] = convertDraftUnits(draft, previousUnits, units);
    } else {
      next[index] = loggedDraft(item, index, units);
    }
  }
  return next;
}

function convertDraftUnits(draft: SetRowState, from: UnitPreferences, to: UnitPreferences): SetRowState {
  if (from.weightUnit === to.weightUnit && from.distanceUnit === to.distanceUnit) return draft;
  const next = { ...draft };
  if (from.weightUnit !== to.weightUnit && draft.weight.trim()) {
    const parsed = parseDraftNumber(draft.weight);
    const kg = parsed == null ? null : displayWeightToKg(parsed, from.weightUnit);
    const converted = kgToDisplayWeight(kg, to.weightUnit);
    if (converted != null) next.weight = String(converted);
  }
  if (from.distanceUnit !== to.distanceUnit && draft.distance.trim()) {
    const parsed = parseDraftNumber(draft.distance);
    const meters = parsed == null ? null : displayDistanceToMeters(parsed, from.distanceUnit);
    const converted = metersToDisplayDistance(meters, to.distanceUnit);
    if (converted != null) next.distance = String(converted);
  }
  return next;
}

function parseDraftNumber(raw: string): number | null {
  const parsed = Number(raw.trim().replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
}
