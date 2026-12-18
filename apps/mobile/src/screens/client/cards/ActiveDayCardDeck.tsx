import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { SessionItem } from '../../../data/hooks/useTodaySession';
import { PrimaryButton } from '../../../theme/primitives';
import { useThemedStyles, type MobileTheme } from '../../../theme/theme';
import { readSessionYoutubeUrl } from '../active-exercise.helpers';
import { buildRounds, canRunGroup, findOpenStep, hasStartedBlock, loggedResolver } from '../circuit-rounds';
import { buildExerciseBlocks } from '../exercise-group.utils';
import { ExerciseOrderBadge } from '../ExerciseOrderBadge';
import { countSessionItemProgress, isExerciseDotDone, isListedExerciseDone } from '../session-completion.utils';
import { CardDeck } from './CardDeck';
import { ExerciseCardMedia } from './ExerciseCardMedia';

export type ActiveDayCardDeckProps = {
  exercises: SessionItem[];
  finished: boolean;
  finishedExerciseIds?: ReadonlySet<string>;
  onRunBlock?: (group: SessionItem[]) => void;
  onSelectExercise: (item: SessionItem, group: SessionItem[]) => void;
};

type ActiveDeckEntry = {
  blockType: 'single' | 'superset' | 'circuit';
  exercise: SessionItem;
  group: SessionItem[];
  groupIndex: number;
};

export type ActiveCardActionMode =
  | { kind: 'single' }
  | { kind: 'group-start'; showEditLink: boolean }
  | { kind: 'group-member'; showEditLink: boolean };

export function resolveActiveCardActionMode(input: {
  blockType: 'single' | 'superset' | 'circuit';
  canRunGroup: boolean;
  complete: boolean;
  finished: boolean;
  groupIndex: number;
  hasLoggedSets: boolean;
}): ActiveCardActionMode {
  if (input.blockType === 'single' || input.finished || !input.canRunGroup) {
    return { kind: 'single' };
  }
  const showEditLink = input.hasLoggedSets || input.complete;
  return input.groupIndex === 0 ? { kind: 'group-start', showEditLink } : { kind: 'group-member', showEditLink };
}

export function buildActiveDayCardEntries(exercises: SessionItem[]): ActiveDeckEntry[] {
  const blocks = buildExerciseBlocks(exercises);
  const entries: ActiveDeckEntry[] = [];
  for (const block of blocks) {
    const group = block.exercises as SessionItem[];
    group.forEach((exercise, groupIndex) => {
      entries.push({ blockType: block.type, exercise, group, groupIndex });
    });
  }
  return entries;
}

export function ActiveDayCardDeck(props: ActiveDayCardDeckProps): React.JSX.Element {
  const { t } = useTranslation();
  const entries = useMemo(() => buildActiveDayCardEntries(props.exercises), [props.exercises]);
  const totalExercises = props.exercises.length;

  return (
    <CardDeck
      data={entries}
      isItemComplete={(entry) => isExerciseDotDone(entry.exercise, props.finishedExerciseIds)}
      keyExtractor={(entry) => entry.exercise.id}
      renderItem={(entry) => (
        <ActiveDayExerciseCard
          complete={isListedExerciseDone(entry.exercise, props.finishedExerciseIds)}
          entry={entry}
          finished={props.finished}
          onRunBlock={props.onRunBlock}
          onSelect={() => props.onSelectExercise(entry.exercise, entry.group)}
          t={t}
          totalExercises={totalExercises}
        />
      )}
      testID="active-day-deck"
    />
  );
}

function ActiveDayExerciseCard(props: {
  complete: boolean;
  entry: ActiveDeckEntry;
  finished: boolean;
  onRunBlock?: (group: SessionItem[]) => void;
  onSelect: () => void;
  t: TFunction;
  totalExercises: number;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const { blockType, exercise, group, groupIndex } = props.entry;
  const progress = countSessionItemProgress(exercise);
  const ratio = progress.total > 0 ? Math.min(1, progress.done / progress.total) : 0;
  const order = exercise.completionOrder;
  const runnable = props.onRunBlock != null && canRunGroup(group);
  const actionMode = resolveActiveCardActionMode({
    blockType,
    canRunGroup: runnable,
    complete: props.complete,
    finished: props.finished,
    groupIndex,
    hasLoggedSets: progress.done > 0,
  });

  return (
    <View style={[styles.card, props.complete && styles.cardDone]} testID="active-day-card">
      {blockType !== 'single' ? (
        <View style={styles.groupBadge} testID="active-day-card-group-badge">
          <Text style={styles.groupBadgeText}>
            {`${props.t(blockType === 'superset' ? 'mobile.client.session.superset' : 'mobile.client.session.circuit')} · ${
              blockType === 'superset' ? `A${groupIndex + 1}` : `${groupIndex + 1}/${group.length}`
            }`}
          </Text>
        </View>
      ) : null}
      <ExerciseCardMedia
        category={exercise.type}
        mediaUrl={exercise.mediaUrl}
        title={exercise.displayName}
        youtubeUrl={readSessionYoutubeUrl(exercise)}
      />
      <View style={styles.titleRow}>
        <Text style={styles.title}>{exercise.displayName}</Text>
        {props.complete ? (
          <View style={styles.donePill} testID="active-day-card-done">
            <Text style={styles.donePillText}>{props.t('mobile.client.session.done')}</Text>
          </View>
        ) : null}
        {props.complete && typeof order === 'number' ? (
          <ExerciseOrderBadge order={order} total={props.totalExercises} />
        ) : null}
      </View>
      <View style={styles.progressBlock}>
        <Text style={styles.progressLabel} testID="active-day-card-progress">
          {props.t('mobile.client.cardView.setsProgress', progress)}
        </Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.round(ratio * 100)}%` }]} />
        </View>
      </View>
      <ActiveDayCardActions
        actionMode={actionMode}
        blockType={blockType}
        complete={props.complete}
        finished={props.finished}
        group={group}
        onRunBlock={props.onRunBlock}
        onSelect={props.onSelect}
        t={props.t}
      />
    </View>
  );
}

function ActiveDayCardActions(props: {
  actionMode: ActiveCardActionMode;
  blockType: 'single' | 'superset' | 'circuit';
  complete: boolean;
  finished: boolean;
  group: SessionItem[];
  onRunBlock?: (group: SessionItem[]) => void;
  onSelect: () => void;
  t: TFunction;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  if (props.actionMode.kind === 'single') {
    const label = props.t(
      props.finished
        ? 'mobile.client.exercise.view'
        : props.complete
          ? 'mobile.client.exercise.edit'
          : 'mobile.client.cardView.openExercise',
    );
    return <PrimaryButton label={label} onPress={props.onSelect} variant={props.complete ? 'primary' : 'success'} />;
  }
  const hintKey =
    props.blockType === 'superset' ? 'mobile.client.cardView.partOfSuperset' : 'mobile.client.cardView.partOfCircuit';
  return (
    <View style={styles.actionsWrap}>
      {props.actionMode.kind === 'group-start' && props.onRunBlock ? (
        <PrimaryButton
          label={groupRunLabel(props.group, props.t)}
          onPress={() => props.onRunBlock!(props.group)}
          variant={'success'}
        />
      ) : (
        <Text style={styles.groupHint} testID="active-day-card-group-hint">
          {props.t(hintKey)}
        </Text>
      )}
      {props.actionMode.showEditLink ? (
        <Pressable
          accessibilityRole={'button'}
          onPress={props.onSelect}
          style={styles.editLink}
          testID="active-day-card-edit-link"
        >
          <Text style={styles.editLinkText}>{props.t('mobile.client.exercise.edit')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function groupRunLabel(group: SessionItem[], t: TFunction): string {
  const rounds = buildRounds(group);
  const open = findOpenStep(rounds, loggedResolver());
  const kind = group[0]?.groupType === 'SUPERSET' ? 'superset' : 'circuit';
  if (!open) return t(`mobile.client.circuit.review.${kind}`);
  return t(`mobile.client.circuit.${hasStartedBlock(group) ? 'continue' : 'start'}.${kind}`);
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    actionsWrap: { gap: 8 },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radius2xl,
      borderWidth: 1,
      gap: 12,
      padding: 16,
    },
    cardDone: { borderColor: t.emerald },
    donePill: { backgroundColor: t.emeraldSoft, borderRadius: t.radiusFull, paddingHorizontal: 10, paddingVertical: 4 },
    donePillText: { color: t.success, fontSize: 12, fontWeight: '700' },
    editLink: { alignItems: 'center', paddingVertical: 6 },
    editLinkText: { color: t.accentText, fontSize: 13, fontWeight: '700' },
    groupBadge: {
      alignSelf: 'flex-start',
      backgroundColor: t.bgNavy,
      borderRadius: t.radiusFull,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    groupBadgeText: { color: t.textOnNavy, fontSize: 11, fontWeight: '700' },
    groupHint: { color: t.textMuted, fontSize: 13, fontWeight: '600', paddingVertical: 6, textAlign: 'center' },
    progressBlock: { gap: 6 },
    progressFill: { backgroundColor: t.accent, borderRadius: t.radiusFull, height: 6 },
    progressLabel: { color: t.textMuted, fontSize: 13, fontWeight: '700' },
    progressTrack: { backgroundColor: t.bgSoft, borderRadius: t.radiusFull, height: 6, overflow: 'hidden', width: '100%' },
    title: { color: t.textStrong, flex: 1, fontSize: 18, fontWeight: '800' },
    titleRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  });
}
