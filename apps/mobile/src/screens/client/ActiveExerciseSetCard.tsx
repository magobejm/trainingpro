import React, { useState } from 'react';
import { useHeartRateProposal } from '../../health/use-heart-rate';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { TFunction } from 'i18next';
import type { ExerciseHistoryEntry } from '@trainerpro/shared';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useUnitPreferences } from '../../store/client-preferences.store';
import { useRestPreferencesStore } from '../../store/rest-preferences.store';
import { LB_PER_KG, roundTo, weightUnitLabel, type UnitPreferences, type WeightUnit } from '../../utils/units';
import { unlockRestAudio } from '../../features/timers/rest-sound';
import { saveSetAndMaybeRest } from '../../features/timers/rest-shift';
import { advancedTechniqueDisplayLabel } from './advanced-technique.utils';
import { CircularCountdown } from './CircularCountdown';
import { CurrentSetFields, SetRestControl, SetSaveButton } from './ActiveExerciseSetPanel';
import { resolvePlannedSet } from './planned-set.utils';
import { SetCopyActions } from './SetCopyActions';
import { SetNoteModal } from './SetNoteModal';
import { draftHasCopy, historyDraft, matchHistorySet, sourceOccurrence, targetDraft } from './set-copy';
import {
  getRestSeconds,
  getSetColumns,
  readTargetValue,
  restWasRecorded,
  type SetRowState,
} from './active-exercise.helpers';
import { loggedDraft, setDraftMatchesLogged } from './active-exercise.save';
import { useActiveSetDraft } from './active-exercise.draft';
import { useActiveSetSave } from './active-exercise.session';
import type { SessionItem } from '../../data/hooks/useTodaySession';
import type { RestState } from './session-rest.types';

type SetCardScreen = {
  completedRestKeys: string[];
  exerciseGroup: SessionItem[];
  item: SessionItem;
  onExpandRest: () => void;
  onStartRest: (setKey: string, seconds: number) => void;
  readOnly?: boolean;
  restState: RestState | null;
};

export function ExerciseSetCard(props: {
  draft: ReturnType<typeof useActiveSetDraft>;
  history: ExerciseHistoryEntry[];
  onFocus: (node: number) => void;
  onSetSaved?: (setIndex: number) => void;
  remaining: number | null;
  save: ReturnType<typeof useActiveSetSave>;
  screen: SetCardScreen;
  setIndex: number;
  t: TFunction;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const units = useUnitPreferences();
  const [detailOpen, setDetailOpen] = useState(false);
  const view = readSetView(
    props.screen.item,
    props.setIndex,
    props.draft.drafts[props.setIndex],
    props.save.restSeconds.current[props.setIndex],
    units,
  );
  const defaultRestSeconds = useRestPreferencesStore((state) => state.defaultRestSeconds);
  const rest = useSetRest(props, view.setKey, defaultRestSeconds);
  const autoStart = useRestPreferencesStore((state) => state.autoStartRest);
  const heart = useHeartRateProposal(props.screen.item.type, props.setIndex, props.draft);
  const values = setCopy(props, units);
  const planned = resolvePlannedSet(props.screen.item.plannedSets, props.setIndex);
  const suggestion = formatSuggestion(planned?.suggestedWeightKg, planned?.weightKg, units.weightUnit);
  const techniqueRaw = planned?.advancedTechnique?.trim() ?? '';
  const techniqueLabel = techniqueRaw ? advancedTechniqueDisplayLabel(techniqueRaw, props.t) : '';
  const setNote = planned?.note?.trim() ?? '';
  return (
    <View style={styles.setCard}>
      <SetCardHeader
        onOpenDetail={() => setDetailOpen(true)}
        onStartRest={() => {
          unlockRestAudio();
          props.screen.onStartRest(view.setKey, rest.seconds);
        }}
        props={props}
        rest={rest}
        techniqueLabel={techniqueLabel}
      />
      {setNote ? (
        <View style={styles.setNoteBox}>
          <Text style={styles.setNoteText}>{setNote}</Text>
        </View>
      ) : null}
      {suggestion ? (
        <Text style={styles.suggestion}>
          {units.weightUnit === 'kg'
            ? props.t('client.today.suggestedLoad', { kg: suggestion })
            : props.t('client.today.suggestedLoadUnit', {
                unit: weightUnitLabel(units.weightUnit),
                value: suggestion,
              })}
        </Text>
      ) : null}
      <SetCopyActions
        lastEnabled={values.lastEnabled}
        onCopyLast={() => props.draft.replaceSet(props.setIndex, values.last)}
        onCopyTarget={() => props.draft.replaceSet(props.setIndex, values.target)}
        readOnly={props.screen.readOnly}
        t={props.t}
        targetEnabled={values.targetEnabled}
      />
      <CurrentSetFields
        columns={view.columns}
        draft={props.draft.drafts[props.setIndex] ?? loggedDraft(props.screen.item, props.setIndex, units)}
        onChange={(key, value) => props.draft.updateField(props.setIndex, key, value)}
        onFocus={props.onFocus}
        onOpenRom={() => props.draft.setRomSet(props.setIndex)}
        readOnly={props.screen.readOnly}
        t={props.t}
        targets={view.targets}
        units={units}
      />
      {heart ? <Text style={styles.setTitle}>{props.t('mobile.client.health.heartRate', heart)}</Text> : null}
      {props.screen.readOnly ? null : (
        <SetSaveButton
          busy={props.save.busy || props.save.finishing}
          clean={view.clean}
          failed={props.save.failedSets.has(props.setIndex)}
          onSave={() => void saveCurrentSet(props, rest.done, rest.seconds, view.setKey, autoStart)}
          saving={props.save.savingSet === props.setIndex}
          setIndex={props.setIndex}
          t={props.t}
        />
      )}
      {techniqueLabel || setNote ? (
        <SetNoteModal
          item={props.screen.item}
          onClose={() => setDetailOpen(false)}
          setIndex={props.setIndex}
          visible={detailOpen}
        />
      ) : null}
    </View>
  );
}

function SetCardHeader(input: {
  onOpenDetail: () => void;
  onStartRest: () => void;
  props: {
    remaining: number | null;
    screen: SetCardScreen;
    setIndex: number;
    t: TFunction;
  };
  rest: { active: boolean; done: boolean; seconds: number };
  techniqueLabel: string;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const { props, rest, techniqueLabel } = input;
  return (
    <View style={styles.setHeader}>
      <View style={styles.setTitleBlock}>
        <Text style={styles.setTitle}>{`${props.t('client.today.set')} ${props.setIndex}`}</Text>
        {techniqueLabel ? (
          <Pressable
            accessibilityLabel={techniqueLabel}
            accessibilityRole={'button'}
            onPress={input.onOpenDetail}
            style={styles.techniqueBadge}
          >
            <Text style={styles.techniqueBadgeText}>{`${techniqueLabel} ⓘ`}</Text>
          </Pressable>
        ) : null}
      </View>
      {rest.seconds > 0 ? (
        <SetRestControl
          active={rest.active}
          completed={rest.done}
          countdown={<RestCountdown remaining={props.remaining} total={rest.seconds} />}
          disabled={props.screen.readOnly === true || (props.screen.restState != null && !rest.active)}
          onExpand={props.screen.onExpandRest}
          onStart={input.onStartRest}
          remaining={rest.active ? props.remaining : null}
          restSeconds={rest.seconds}
          t={props.t}
        />
      ) : null}
    </View>
  );
}

function formatSuggestion(
  suggested: null | number | undefined,
  plannedKg: null | number | undefined,
  weightUnit: WeightUnit = 'kg',
): null | string {
  if (suggested == null || !Number.isFinite(suggested)) return null;
  if (plannedKg == null || !Number.isFinite(plannedKg)) return null;
  const rawDelta = suggested - plannedKg;
  const delta = weightUnit === 'lb' ? roundTo(rawDelta * LB_PER_KG, 1) : Math.round(rawDelta * 100) / 100;
  if (delta === 0) return null;
  const text = String(Math.abs(delta)).replace('.', ',');
  return delta > 0 ? `+${text}` : `-${text}`;
}

function useSetRest(props: { screen: SetCardScreen; setIndex: number }, setKey: string, defaultRestSeconds: number) {
  const seconds = getRestSeconds(props.screen.item, props.setIndex, defaultRestSeconds);
  const active = props.screen.restState?.setKey === setKey;
  const markedDone = props.screen.completedRestKeys.includes(setKey);
  return { active, done: markedDone || restWasRecorded(props.screen.item, props.setIndex), seconds };
}

function saveCurrentSet(
  props: {
    onSetSaved?: (setIndex: number) => void;
    save: ReturnType<typeof useActiveSetSave>;
    screen: SetCardScreen;
    setIndex: number;
  },
  restDone: boolean,
  restSeconds: number,
  setKey: string,
  autoStart: boolean,
): void {
  unlockRestAudio();
  void saveSetAndMaybeRest({
    enabled: autoStart,
    onSaved: () => props.onSetSaved?.(props.setIndex),
    readOnly: props.screen.readOnly === true,
    restActive: props.screen.restState != null,
    restDone,
    restSeconds,
    run: () => props.save.run([props.setIndex]),
    start: () => props.screen.onStartRest(setKey, restSeconds),
  });
}

function setCopy(
  props: {
    draft: ReturnType<typeof useActiveSetDraft>;
    history: ExerciseHistoryEntry[];
    screen: SetCardScreen;
    setIndex: number;
  },
  units: UnitPreferences,
) {
  const target = targetDraft(props.screen.item, props.setIndex, units);
  const occurrence = sourceOccurrence(props.screen.exerciseGroup, props.screen.item);
  const matched = matchHistorySet(props.history, props.setIndex, occurrence);
  const last = matched ? historyDraft(props.screen.item, matched, units) : {};
  return {
    last,
    lastEnabled: draftHasCopy(last),
    target,
    targetEnabled: draftHasCopy(target),
  };
}

function readSetView(
  item: SessionItem,
  setIndex: number,
  draft: SetRowState | undefined,
  restSeconds: number | undefined,
  units: UnitPreferences,
) {
  const columns = getSetColumns(item, units);
  return {
    clean: setDraftMatchesLogged(item, setIndex, draft ?? loggedDraft(item, setIndex, units), restSeconds, units),
    columns,
    setKey: `${item.id}:${setIndex}`,
    targets: Object.fromEntries(columns.map((column) => [column.key, readTargetValue(item, setIndex, column.key, units)])),
  };
}

function RestCountdown(props: { remaining: number | null; total: number }): React.JSX.Element {
  return <CircularCountdown remaining={props.remaining ?? 0} size={40} strokeWidth={4} totalSeconds={props.total} />;
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    setCard: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radius2xl,
      borderWidth: 1,
      gap: 12,
      padding: 16,
    },
    setHeader: { alignItems: 'center', flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
    setNoteBox: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    setNoteText: { color: t.text, fontSize: 13, lineHeight: 18 },
    setTitleBlock: { flex: 1, gap: 4 },
    suggestion: { color: t.textMuted, fontSize: 13, fontWeight: '700' },
    setTitle: { color: t.textStrong, fontSize: 16, fontWeight: '800' },
    techniqueBadge: {
      alignSelf: 'flex-start',
      backgroundColor: t.indigoSoft,
      borderRadius: t.radiusFull,
      justifyContent: 'center',
      minHeight: 28,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    techniqueBadgeText: { color: t.indigo, fontSize: 12, fontWeight: '700' },
  });
}
