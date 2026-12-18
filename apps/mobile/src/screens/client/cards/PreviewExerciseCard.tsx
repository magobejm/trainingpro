import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  formatExerciseRepRange,
  isAdvancedRoutineSet,
  type ClientRoutineExercise,
  type ClientRoutineSet,
  type RoutineSetColumn,
} from '@trainerpro/shared';
import type { TFunction } from 'i18next';
import { useUnitPreferences } from '../../../store/client-preferences.store';
import { useThemedStyles, type MobileTheme } from '../../../theme/theme';
import { advancedTechniqueDisplayLabel } from '../advanced-technique.utils';
import { routineSetColumnsForUnits } from '../routine-exercise-set.utils';
import { ExerciseCardMedia } from './ExerciseCardMedia';

export type PreviewExerciseCardProps = {
  blockType: 'single' | 'superset' | 'circuit';
  exercise: ClientRoutineExercise;
  groupIndex: number;
  groupSize: number;
};

export function PreviewExerciseCard(props: PreviewExerciseCardProps): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const units = useUnitPreferences();
  const { blockType, exercise, groupIndex, groupSize } = props;
  const columns = routineSetColumnsForUnits(exercise.type, exercise.lockedFields, units);
  const repRange = formatExerciseRepRange(exercise);
  const instructions = exercise.coachInstructions?.trim() ?? '';
  const trainerNote = exercise.notes?.trim() ?? '';

  return (
    <View style={styles.card} testID="preview-exercise-card">
      {blockType !== 'single' ? (
        <GroupHeaderBadge blockType={blockType} groupIndex={groupIndex} groupSize={groupSize} t={t} />
      ) : null}
      <ExerciseCardMedia
        category={exercise.type}
        mediaUrl={exercise.mediaUrl}
        title={exercise.displayName}
        youtubeUrl={exercise.youtubeUrl}
      />
      <View style={styles.titleBlock}>
        <Text style={styles.title}>{exercise.displayName}</Text>
        {repRange ? <Text style={styles.repRange}>{`${t('mobile.client.exercise.repRange')} ${repRange}`}</Text> : null}
      </View>
      {exercise.sets.length > 0 ? <PreviewSetTable columns={columns} sets={exercise.sets} t={t} /> : null}
      {instructions ? <NoteBlock label={t('client.notes.exerciseInstructions')} text={instructions} /> : null}
      {trainerNote ? <NoteBlock label={t('client.notes.trainerNote')} text={trainerNote} /> : null}
    </View>
  );
}

function GroupHeaderBadge(props: {
  blockType: 'superset' | 'circuit';
  groupIndex: number;
  groupSize: number;
  t: TFunction;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const typeLabel = props.t(
    props.blockType === 'superset' ? 'mobile.client.session.superset' : 'mobile.client.session.circuit',
  );
  const orderLabel =
    props.blockType === 'superset' ? `A${props.groupIndex + 1}` : `${props.groupIndex + 1}/${props.groupSize}`;
  return (
    <View style={styles.groupBadge} testID="preview-card-group-badge">
      <Text style={styles.groupBadgeText}>{`${typeLabel} · ${orderLabel}`}</Text>
    </View>
  );
}

function PreviewSetTable(props: { columns: RoutineSetColumn[]; sets: ClientRoutineSet[]; t: TFunction }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tableScroll}>
      <View style={styles.table}>
        <View style={styles.tableHeaderRow}>
          <Text style={[styles.tableHeaderCell, styles.seriesCol]}>{props.t('client.today.set')}</Text>
          {props.columns.map((column) => (
            <Text key={column.key} numberOfLines={1} style={[styles.tableHeaderCell, styles.valueCol]}>
              {props.t(column.labelKey).toUpperCase()}
            </Text>
          ))}
        </View>
        {props.sets.map((set) => (
          <PreviewSetRow columns={props.columns} key={set.setIndex} set={set} t={props.t} />
        ))}
      </View>
    </ScrollView>
  );
}

function PreviewSetRow(props: { columns: RoutineSetColumn[]; set: ClientRoutineSet; t: TFunction }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const { columns, set, t } = props;
  const advanced = isAdvancedRoutineSet(set);
  const setLabel = `${t('client.today.set')} ${set.setIndex + 1}`;
  return (
    <View style={styles.tableRow}>
      <View style={styles.seriesCol}>
        <Text style={styles.seriesNumber}>{setLabel}</Text>
        {advanced ? (
          <Text numberOfLines={1} style={styles.advancedLabel}>
            {advancedTechniqueDisplayLabel(set.advancedTechnique!.trim(), t)}
          </Text>
        ) : null}
        {set.note ? <Text style={styles.advancedLabel}>{set.note}</Text> : null}
      </View>
      {columns.map((column) => (
        <Text key={column.key} numberOfLines={1} style={[styles.tableCell, styles.valueCol]}>
          {column.format(set)}
        </Text>
      ))}
    </View>
  );
}

function NoteBlock(props: { label: string; text: string }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.noteBox}>
      <Text style={styles.noteLabel}>{props.label}</Text>
      <Text style={styles.noteText}>{props.text}</Text>
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    advancedLabel: { color: t.indigo, fontSize: 11, fontWeight: '700' },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radius2xl,
      borderWidth: 1,
      gap: 12,
      padding: 16,
    },
    groupBadge: {
      alignSelf: 'flex-start',
      backgroundColor: t.bgNavy,
      borderRadius: t.radiusFull,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    groupBadgeText: { color: t.textOnNavy, fontSize: 11, fontWeight: '700' },
    noteBox: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusMd,
      borderWidth: 1,
      gap: 4,
      padding: 10,
    },
    noteLabel: { color: t.accentText, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
    noteText: { color: t.text, fontSize: 13, lineHeight: 18 },
    repRange: { color: t.textMuted, fontSize: 13, fontWeight: '600' },
    seriesCol: { paddingRight: 8, width: 90 },
    seriesNumber: { color: t.textStrong, fontSize: 13, fontWeight: '700' },
    table: { gap: 4 },
    tableCell: { color: t.text, fontSize: 13, fontWeight: '600' },
    tableHeaderCell: { color: t.textMuted, fontSize: 11, fontWeight: '700' },
    tableHeaderRow: {
      borderBottomColor: t.border,
      borderBottomWidth: 1,
      flexDirection: 'row',
      paddingBottom: 6,
    },
    tableRow: { alignItems: 'center', flexDirection: 'row', paddingVertical: 5 },
    tableScroll: { maxWidth: '100%' },
    title: { color: t.textStrong, fontSize: 18, fontWeight: '800' },
    titleBlock: { gap: 4 },
    valueCol: { paddingHorizontal: 6, textAlign: 'center', width: 72 },
  });
}
