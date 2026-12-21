import React, { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { buildExerciseBlocks, type ClientRoutineExercise } from '@trainerpro/shared';
import type { ClientRoutineDay } from '../../../data/hooks/useClientRoutineQuery';
import { useClientShellStyles } from '../../../shell/client/client-shell.styles';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../../theme/theme';
import { RoutineBlock, WorkoutSection, warmupExerciseCount } from '../WorkoutWarmups';
import { CardDeck } from './CardDeck';
import { PreviewExerciseCard } from './PreviewExerciseCard';

export type PreviewCardItem = {
  blockType: 'single' | 'superset' | 'circuit';
  exercise: ClientRoutineExercise;
  groupIndex: number;
  groupSize: number;
};

export function buildPreviewCardItems(exercises: readonly ClientRoutineExercise[]): PreviewCardItem[] {
  const blocks = buildExerciseBlocks([...exercises]);
  const items: PreviewCardItem[] = [];
  for (const block of blocks) {
    const groupSize = block.exercises.length;
    block.exercises.forEach((exercise, groupIndex) => {
      items.push({ blockType: block.type, exercise, groupIndex, groupSize });
    });
  }
  return items;
}

export function RoutineDayPreviewCards({
  day,
  loading = false,
}: {
  day: ClientRoutineDay;
  loading?: boolean;
}): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const s = useClientShellStyles();
  const styles = useThemedStyles(createStyles);
  const warmups = day.warmups ?? [];
  const warmupCount = warmupExerciseCount(warmups);
  const warmupExercises = useMemo(() => warmups.flatMap((entry) => entry.exercises), [warmups]);
  const warmupItems = useMemo(() => buildPreviewCardItems(warmupExercises), [warmupExercises]);
  const routineItems = useMemo(() => buildPreviewCardItems(day.exercises), [day.exercises]);

  return (
    <View style={styles.root}>
      {!warmupCount ? (
        <View style={styles.headerRow}>
          <Text style={styles.dayTitle}>{day.title}</Text>
          {!loading || day.exercises.length > 0 ? (
            <View style={s.dayExPill}>
              <Text style={s.dayExPillText}>{t('client.planning.exercisesCount', { count: day.exercises.length })}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {warmupCount > 0 ? (
        <WorkoutSection
          count={warmupCount}
          icon={'warmup'}
          initialOpen={false}
          subtitle={t('mobile.client.warmup.subtitle')}
          title={t('mobile.client.warmup.title')}
        >
          <Text style={styles.warmupNotice}>{t('mobile.client.warmup.instructionsOnly')}</Text>
          <CardDeck
            data={warmupItems}
            keyExtractor={(entry) => entry.exercise.id}
            renderItem={(entry) => <PreviewExerciseCard {...entry} />}
            testID="preview-warmup-deck"
          />
        </WorkoutSection>
      ) : null}

      <RoutineBlock count={day.exercises.length} warmups={warmups}>
        {routineItems.length > 0 ? (
          <CardDeck
            data={routineItems}
            keyExtractor={(entry) => entry.exercise.id}
            renderItem={(entry) => <PreviewExerciseCard {...entry} />}
            testID="preview-routine-deck"
          />
        ) : loading ? (
          <View style={styles.loadingState} testID="preview-routine-loading">
            <ActivityIndicator color={theme.accentText} />
          </View>
        ) : (
          <Text style={styles.emptyText}>{t('client.today.empty')}</Text>
        )}
      </RoutineBlock>
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    dayTitle: { color: t.textStrong, flex: 1, fontSize: 24, fontWeight: '800' },
    emptyText: { color: t.textMuted, fontSize: 14, paddingVertical: 12 },
    headerRow: { alignItems: 'center', flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
    loadingState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 24 },
    root: { gap: 12 },
    warmupNotice: {
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
      color: t.textStrong,
      fontSize: 13,
      fontWeight: '600',
      lineHeight: 19,
      padding: 10,
    },
  });
}
