import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  formatExerciseRepRange,
  isAdvancedRoutineSet,
  summarizeExerciseSets,
  type ClientRoutineExercise,
  type ClientRoutineSet,
  type RoutineSetColumn,
} from '@trainerpro/shared';
import type { TFunction } from 'i18next';
import { useUnitPreferences } from '../../../store/client-preferences.store';
import { useThemedStyles, type MobileTheme } from '../../../theme/theme';
import { formatWeight, type UnitPreferences } from '../../../utils/units';
import { advancedTechniqueDisplayLabel } from '../advanced-technique.utils';
import { routineSetColumnsForUnits } from '../routine-exercise-set.utils';
import { ExerciseCardMedia } from './ExerciseCardMedia';

const CHEVRON_COLLAPSED = '▾';
const CHEVRON_EXPANDED = '▴';

export type PreviewExerciseCardProps = {
  blockType: 'single' | 'superset' | 'circuit';
  exercise: ClientRoutineExercise;
  groupIndex: number;
  groupSize: number;
  initialExpanded?: boolean;
};

export function formatPreviewExerciseSummary(exercise: ClientRoutineExercise, units: UnitPreferences, t: TFunction): string {
  const { repsLabel, setCount, weightKg } = summarizeExerciseSets(exercise);
  const parts: string[] = [];
  if (setCount > 0) {
    parts.push(`${setCount} ${t(setCount === 1 ? 'client.today.set' : 'client.today.sets').toLowerCase()}`);
  }
  if (repsLabel) parts.push(`${repsLabel} ${t('mobile.client.exercise.repsShort')}`);
  if (weightKg != null) parts.push(formatWeight(weightKg, units.weightUnit, { fallback: '-' }));
  return parts.join(' · ');
}

export function PreviewExerciseCard(props: PreviewExerciseCardProps): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const units = useUnitPreferences();
  const { blockType, exercise, groupIndex, groupSize } = props;
  const [expanded, setExpanded] = useState(props.initialExpanded === true);
  const columns = routineSetColumnsForUnits(exercise.type, exercise.lockedFields, units);
  const summary = formatPreviewExerciseSummary(exercise, units, t);
  const instructions = exercise.coachInstructions?.trim() ?? '';
  const trainerNote = exercise.notes?.trim() ?? '';
  const hasDetail = exercise.sets.length > 0 || Boolean(instructions) || Boolean(trainerNote);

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
        {summary ? (
          <Text style={styles.summary} testID="preview-exercise-summary">
            {summary}
          </Text>
        ) : null}
      </View>
      {!expanded ? (
        <PreviewNotesIndicator hasInstructions={Boolean(instructions)} hasTrainerNote={Boolean(trainerNote)} t={t} />
      ) : null}
      {hasDetail ? <PreviewDetailToggle expanded={expanded} onToggle={() => setExpanded((prev) => !prev)} t={t} /> : null}
      {expanded && hasDetail ? (
        <PreviewExpandedDetail
          columns={columns}
          exercise={exercise}
          instructions={instructions}
          t={t}
          trainerNote={trainerNote}
        />
      ) : null}
    </View>
  );
}

function PreviewNotesIndicator(props: {
  hasInstructions: boolean;
  hasTrainerNote: boolean;
  t: TFunction;
}): React.JSX.Element | null {
  const styles = useThemedStyles(createStyles);
  if (!props.hasInstructions && !props.hasTrainerNote) return null;
  return (
    <View style={styles.indicatorRow} testID="preview-card-notes-indicator">
      {props.hasInstructions ? (
        <View style={styles.indicatorPill}>
          <Text style={styles.indicatorText}>{props.t('mobile.client.exercise.indications')}</Text>
        </View>
      ) : null}
      {props.hasTrainerNote ? (
        <View style={styles.indicatorPill}>
          <Text style={styles.indicatorText}>{props.t('client.notes.trainerNote')}</Text>
        </View>
      ) : null}
    </View>
  );
}

function PreviewDetailToggle(props: { expanded: boolean; onToggle: () => void; t: TFunction }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const label = props.t(props.expanded ? 'mobile.client.cardView.hideDetails' : 'mobile.client.cardView.showDetails');
  const chevron = props.expanded ? CHEVRON_EXPANDED : CHEVRON_COLLAPSED;
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole={'button'}
      accessibilityState={{ expanded: props.expanded }}
      onPress={props.onToggle}
      style={styles.detailToggle}
      testID="preview-card-detail-toggle"
    >
      <Text style={styles.detailToggleText}>{`${label} ${chevron}`}</Text>
    </Pressable>
  );
}

function PreviewExpandedDetail(props: {
  columns: RoutineSetColumn[];
  exercise: ClientRoutineExercise;
  instructions: string;
  t: TFunction;
  trainerNote: string;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const repRange = formatExerciseRepRange(props.exercise);
  return (
    <View style={styles.detailsWrap} testID="preview-card-details">
      {repRange ? <Text style={styles.repRange}>{`${props.t('mobile.client.exercise.repRange')} ${repRange}`}</Text> : null}
      {props.exercise.sets.length > 0 ? (
        <PreviewSetTable columns={props.columns} sets={props.exercise.sets} t={props.t} />
      ) : null}
      {props.instructions ? (
        <NoteBlock label={props.t('client.notes.exerciseInstructions')} text={props.instructions} />
      ) : null}
      {props.trainerNote ? <NoteBlock label={props.t('client.notes.trainerNote')} text={props.trainerNote} /> : null}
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
    detailToggle: {
      alignItems: 'center',
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    detailToggleText: { color: t.accentText, fontSize: 13, fontWeight: '700' },
    detailsWrap: { borderTopColor: t.border, borderTopWidth: 1, gap: 10, paddingTop: 10 },
    groupBadge: {
      alignSelf: 'flex-start',
      backgroundColor: t.bgNavy,
      borderRadius: t.radiusFull,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    groupBadgeText: { color: t.textOnNavy, fontSize: 11, fontWeight: '700' },
    indicatorPill: { backgroundColor: t.bgSoft, borderRadius: t.radiusFull, paddingHorizontal: 10, paddingVertical: 4 },
    indicatorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    indicatorText: { color: t.textMuted, fontSize: 11, fontWeight: '700' },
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
    summary: { color: t.accentText, fontSize: 14, fontWeight: '700' },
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
