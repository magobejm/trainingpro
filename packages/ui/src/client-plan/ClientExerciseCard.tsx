import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  formatExerciseRepRange,
  isAdvancedRoutineSet,
  routineSetColumnsForType,
  summarizeExerciseSets,
  type ClientRoutineExercise,
  type ClientRoutineSet,
  type RoutineSetColumn,
} from '@trainerpro/shared';
import { useClientPlanStyles, useClientPlanTheme, type ClientPlanTheme } from './light';
type ClientExerciseCardProps = {
  columns?: RoutineSetColumn[];
  exercise: ClientRoutineExercise;
  expanded: boolean;
  onToggle: () => void;
  media?: React.ReactNode;
  onTrainerNote?: () => void;
  onInstructions?: () => void;
  onVideo?: () => void;
  t: (key: string) => string;
  /** Formatea un peso en kg con la unidad que prefiere el cliente. */
  formatWeightKg?: (kg: number) => string;
};

export function exerciseSummaryText(
  exercise: ClientRoutineExercise,
  t: (key: string) => string,
  formatWeightKg: (kg: number) => string = (kg) => `${kg} kg`,
): string {
  const { repsLabel, setCount, weightKg } = summarizeExerciseSets(exercise);
  const parts: string[] = [];
  if (setCount > 0) parts.push(`${setCount} ${t(setCount === 1 ? 'client.today.set' : 'client.today.sets').toLowerCase()}`);
  if (repsLabel) parts.push(`${repsLabel} ${t('mobile.client.exercise.repsShort')}`);
  if (weightKg != null) parts.push(formatWeightKg(weightKg));
  return parts.join(' · ');
}

/* eslint-disable max-lines-per-function -- preview card includes media, notes, and per-set table. */
export function ClientExerciseCard({
  columns: customColumns,
  exercise,
  expanded,
  onToggle,
  media,
  onTrainerNote,
  onInstructions,
  onVideo,
  t,
  formatWeightKg,
}: ClientExerciseCardProps): React.JSX.Element {
  const planTheme = useClientPlanTheme();
  const styles = useClientPlanStyles(createStyles);
  const typeBadge = resolveTypeBadge(exercise.type, planTheme);
  const repRange = formatExerciseRepRange(exercise);
  const summary = exerciseSummaryText(exercise, t, formatWeightKg);
  const hasGenericInstructions = Boolean(exercise.coachInstructions?.trim());
  const hasTrainerNote = Boolean(exercise.notes?.trim());
  const hasVideo = Boolean(exercise.youtubeUrl?.trim());
  const columns = customColumns ?? routineSetColumnsForType(exercise.type, exercise.lockedFields);

  return (
    <>
      <View style={[styles.exerciseCard, styles.card]}>
        <View style={styles.exerciseHeader}>
          <View style={styles.headerLeft}>
            <Text style={styles.exerciseName}>{exercise.displayName}</Text>
            {!expanded && summary ? <Text style={styles.setsHint}>{summary}</Text> : null}
          </View>
          <View style={styles.headerActions}>
            {hasTrainerNote ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('client.notes.trainerNote')}
                onPress={(event) => {
                  event.stopPropagation();
                  onTrainerNote?.();
                }}
                style={styles.iconBtn}
              >
                <Text>{'📄'}</Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={exercise.displayName}
              accessibilityState={{ expanded }}
              onPress={onToggle}
              style={styles.iconBtn}
            >
              <Text style={styles.exerciseChevron}>{expanded ? '▴' : '▾'}</Text>
            </Pressable>
          </View>
        </View>
        {expanded ? (
          <View style={styles.exerciseBody}>
            <Pressable
              disabled={!hasVideo}
              onPress={(event) => {
                event.stopPropagation();
                if (hasVideo) onVideo?.();
              }}
              style={styles.mediaBox}
            >
              {media}
              {hasVideo ? (
                <View style={styles.playOverlay}>
                  <View style={styles.playButton}>
                    <Text style={styles.playIcon}>{'▶'}</Text>
                  </View>
                </View>
              ) : null}
            </Pressable>
            <View style={styles.metaRow}>
              {hasGenericInstructions ? (
                <Pressable
                  onPress={(event) => {
                    event.stopPropagation();
                    onInstructions?.();
                  }}
                >
                  <Text style={styles.metaLink}>{t('mobile.client.exercise.indications')}</Text>
                </Pressable>
              ) : (
                <View />
              )}
              {repRange ? (
                <Text style={styles.metaRange}>{`${t('mobile.client.exercise.repRange')} ${repRange}`}</Text>
              ) : null}
            </View>
            {exercise.sets.length > 0 ? (
              <ScrollView
                contentContainerStyle={styles.tableScrollContent}
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.tableScroll}
              >
                <View style={styles.table}>
                  <View style={styles.tableHeaderRow}>
                    <Text style={[styles.tableHeaderCell, styles.seriesCol]}>{t('client.today.set')}</Text>
                    {columns.map((column) => (
                      <Text
                        key={column.key}
                        numberOfLines={1}
                        style={[styles.tableHeaderCell, columnWidth(column.key, styles)]}
                      >
                        {t(column.labelKey).toUpperCase()}
                      </Text>
                    ))}
                  </View>
                  {exercise.sets.map((set) => (
                    <RoutineSetRow columns={columns} key={set.setIndex} set={set} styles={styles} t={t} />
                  ))}
                </View>
              </ScrollView>
            ) : null}
            <View
              style={[styles.exerciseTypeBadge, { alignSelf: 'flex-start', backgroundColor: typeBadge.bg, marginTop: 8 }]}
            >
              <Text style={[styles.exerciseTypeText, { color: typeBadge.text }]}>{typeBadge.label}</Text>
            </View>
          </View>
        ) : null}
      </View>
    </>
  );
}

function RoutineSetRow(props: {
  columns: ReturnType<typeof routineSetColumnsForType>;
  set: ClientRoutineSet;
  styles: ReturnType<typeof createStyles>;
  t: (key: string) => string;
}): React.JSX.Element {
  const { set, columns, styles, t } = props;
  const advanced = isAdvancedRoutineSet(set);
  const setLabel = `${t('client.today.set')} ${set.setIndex + 1}`;

  return (
    <View style={styles.tableRow}>
      <View style={styles.seriesCol}>
        {advanced ? (
          <View>
            <Text style={styles.seriesNumber}>{setLabel}</Text>
            <Text numberOfLines={1} style={styles.advancedLabel}>
              {advancedTechniqueDisplayLabel(set.advancedTechnique!.trim(), t)}
            </Text>
          </View>
        ) : (
          <Text style={styles.seriesNumber}>{setLabel}</Text>
        )}
        {set.note ? <Text style={styles.advancedLabel}>{set.note}</Text> : null}
      </View>
      {columns.map((column) => (
        <Text key={column.key} numberOfLines={1} style={[styles.tableCell, columnWidth(column.key, styles)]}>
          {column.format(set)}
        </Text>
      ))}
    </View>
  );
}

function resolveTypeBadge(type: string, planTheme: ClientPlanTheme): { bg: string; label: string; text: string } {
  const { colors: c, decorations: d } = planTheme;
  const map: Record<string, { bg: string; label: string; text: string }> = {
    cardio: { bg: c.accentSoft, label: 'Cardio', text: c.accentDark },
    isometric: { bg: d.isometricBackground, label: 'Isométrico', text: c.orange },
    mobility: { bg: c.emeraldSoft, label: 'Movilidad', text: c.success },
    plio: { bg: d.plioBackground, label: 'Pliométrico', text: d.plioText },
    sport: { bg: d.sportBackground, label: 'Deporte', text: c.purple },
    strength: { bg: c.accentSoft, label: 'Fuerza', text: c.accentDark },
  };
  return map[type] ?? { bg: c.accentSoft, label: 'Fuerza', text: c.accentDark };
}

function createCardSectionStyles(planTheme: ClientPlanTheme) {
  const { colors: c, decorations: d } = planTheme;
  return {
    exerciseBody: { gap: 10, paddingTop: 10 },
    exerciseCard: {
      backgroundColor: c.bgCard,
      borderColor: c.border,
      borderRadius: c.radiusXl,
      borderWidth: 1,
      padding: 16,
    },
    exerciseChevron: { color: c.accentText, fontSize: 14 },
    exerciseHeader: { alignItems: 'center' as const, flexDirection: 'row' as const, gap: 8 },
    exerciseName: { color: c.textStrong, flex: 1, fontSize: 16, fontWeight: '700' as const },
    exerciseTypeBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
    exerciseTypeText: { fontSize: 10, fontWeight: '800' as const },
    card: {
      marginBottom: 16,
    },
    headerLeft: {
      flex: 1,
    },
    setsHint: {
      color: c.accentText,
      fontSize: 14,
      fontWeight: '700' as const,
      marginTop: 4,
    },
    headerActions: {
      flexDirection: 'row' as const,
      gap: 8,
    },
    iconBtn: {
      alignItems: 'center' as const,
      backgroundColor: c.accentSoft,
      borderRadius: c.radiusFull,
      height: 36,
      justifyContent: 'center' as const,
      width: 36,
    },
    mediaBox: {
      borderRadius: c.radiusLg,
      height: 160,
      overflow: 'hidden' as const,
      position: 'relative' as const,
      width: '100%' as const,
    },
    playOverlay: {
      ...StyleSheet.absoluteFillObject,
      alignItems: 'center' as const,
      backgroundColor: d.imageOverlay,
      justifyContent: 'center' as const,
    },
    playButton: {
      alignItems: 'center' as const,
      backgroundColor: d.imageLabel,
      borderRadius: 28,
      height: 56,
      justifyContent: 'center' as const,
      width: 56,
    },
    playIcon: {
      color: c.textOnNavy,
      fontSize: 22,
      marginLeft: 3,
    },
  };
}

function createTableSectionStyles(planTheme: ClientPlanTheme) {
  const { colors: c } = planTheme;
  return {
    metaRow: {
      alignItems: 'center' as const,
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      marginTop: 4,
    },
    metaLink: {
      color: c.accentText,
      fontSize: 11,
      fontWeight: '700' as const,
      letterSpacing: 0.4,
      textTransform: 'uppercase' as const,
    },
    metaRange: {
      color: c.accentText,
      fontSize: 11,
      fontWeight: '700' as const,
      letterSpacing: 0.4,
      textTransform: 'uppercase' as const,
    },
    tableScroll: {
      marginTop: 8,
    },
    tableScrollContent: {
      flexGrow: 1,
    },
    table: {
      flexGrow: 1,
      gap: 8,
      minWidth: '100%' as const,
    },
    tableHeaderRow: {
      flexDirection: 'row' as const,
      gap: 8,
    },
    tableHeaderCell: {
      color: c.accentMuted,
      fontSize: 9,
      fontWeight: '700' as const,
      textTransform: 'uppercase' as const,
    },
    tableRow: {
      alignItems: 'flex-start' as const,
      flexDirection: 'row' as const,
      gap: 8,
    },
    seriesCol: {
      minWidth: 64,
      width: 64,
    },
    seriesNumber: {
      color: c.textStrong,
      fontSize: 13,
      fontWeight: '700' as const,
    },
    advancedLabel: {
      color: c.indigo,
      fontSize: 10,
      fontWeight: '700' as const,
      marginTop: 2,
    },
    tableCell: {
      color: c.textStrong,
      fontSize: 13,
      fontWeight: '600' as const,
    },
    compactCell: {
      flexBasis: 32,
      flexGrow: 1,
      flexShrink: 1,
      minWidth: 32,
    },
    mediumCell: {
      flexBasis: 40,
      flexGrow: 1,
      flexShrink: 1,
      minWidth: 36,
    },
    wideCell: {
      flexBasis: 68,
      flexGrow: 1.6,
      flexShrink: 0,
      minWidth: 68,
    },
  };
}

function createStyles(planTheme: ClientPlanTheme) {
  return StyleSheet.create({
    ...createCardSectionStyles(planTheme),
    ...createTableSectionStyles(planTheme),
  });
}

const MEDIUM_COLUMNS = new Set(['distanceMeters', 'rom', 'weightKg']);
const WIDE_COLUMNS = new Set(['durationSeconds', 'restSeconds']);

function columnWidth(key: string, styles: ReturnType<typeof createStyles>): object {
  if (WIDE_COLUMNS.has(key)) return styles.wideCell;
  if (MEDIUM_COLUMNS.has(key)) return styles.mediumCell;
  return styles.compactCell;
}

type AdvancedTechniqueId = 'topSet' | 'backOffSet' | 'clusterSets' | 'myoReps' | 'dropSet';
const ADVANCED_TECHNIQUE_IDS = ['topSet', 'backOffSet', 'clusterSets', 'myoReps', 'dropSet'];
const LEGACY_LABEL_TO_ID: Record<string, AdvancedTechniqueId> = {
  'Top Set': 'topSet',
  'Back-Off Set': 'backOffSet',
  'Cluster Sets': 'clusterSets',
  'Myo-Reps': 'myoReps',
  'Drop Set': 'dropSet',
};

export function advancedTechniqueDisplayLabel(stored: string, t: (k: string) => string): string {
  const id = (ADVANCED_TECHNIQUE_IDS as readonly string[]).includes(stored) ? stored : LEGACY_LABEL_TO_ID[stored];
  if (!id) return stored;
  const key = `coach.routine.advancedTechnique.${id}`;
  const tr = t(key);
  return tr === key ? stored : tr;
}
