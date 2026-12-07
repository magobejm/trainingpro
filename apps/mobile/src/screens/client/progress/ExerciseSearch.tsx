import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { DateRange, ProgressExerciseRef } from '@trainerpro/shared';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../../theme/theme';
import { EXERCISE_CATEGORIES, filterExercises } from './exercise-filter';
import { ExerciseResultCard } from './ExerciseResultCard';
import { ProgressPeriod } from './ProgressPeriod';
import { useProgressExercises } from './use-progress-dashboard';

export function ExerciseSearch(props: {
  range: DateRange;
  onRange: (range: DateRange) => void;
  historyFrom?: string | null;
  onSelect: (exercise: ProgressExerciseRef) => void;
}): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const query = useProgressExercises(props.range);
  const found = useMemo(() => filterExercises(query.data ?? [], search, category), [query.data, search, category]);
  return (
    <View style={styles.stack}>
      <View style={styles.card}>
        <Text style={styles.heading}>{t('mobile.client.progress.searchTitle')}</Text>
        <ProgressPeriod historyFrom={props.historyFrom} onChange={props.onRange} range={props.range} />
        <TextInput
          accessibilityLabel={t('progressDashboard.searchExercises')}
          onChangeText={setSearch}
          placeholder={t('progressDashboard.searchExercises')}
          placeholderTextColor={theme.textMuted}
          style={styles.input}
          value={search}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {(['all', ...EXERCISE_CATEGORIES] as const).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: category === value }}
              onPress={() => setCategory(value)}
              style={[styles.chip, category === value && styles.chipOn]}
            >
              <Text style={[styles.chipText, category === value && styles.chipTextOn]}>
                {value === 'all' ? t('progressDashboard.allCategories') : t(`mobile.client.progress.group.${value}`)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        {query.isLoading ? <ActivityIndicator color={theme.accentText} /> : null}
        {query.isError ? <Text style={styles.muted}>{t('progressDashboard.noData')}</Text> : null}
        {query.data && !found.length ? <Text style={styles.muted}>{t('progressDashboard.emptyExercises')}</Text> : null}
      </View>
      {found.map((exercise) => (
        <ExerciseResultCard
          key={`${exercise.exerciseType}:${exercise.exerciseId}`}
          exercise={exercise}
          onPress={() => props.onSelect(exercise)}
        />
      ))}
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  card: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusXl,
    borderWidth: 1,
    gap: 10,
    padding: 14,
    width: '100%' as const,
  },
  chip: {
    backgroundColor: t.bgSoft,
    borderColor: t.borderStrong,
    borderRadius: t.radiusFull,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipOn: { backgroundColor: t.accent, borderColor: t.accent },
  chipText: { color: t.textStrong, fontSize: 12, fontWeight: '700' as const },
  chipTextOn: { color: t.textOnNavy },
  chips: { gap: 6 },
  heading: { color: t.textStrong, fontSize: 15, fontWeight: '800' as const },
  input: {
    backgroundColor: t.bgSoft,
    borderColor: t.borderStrong,
    borderRadius: t.radiusMd,
    borderWidth: 1,
    color: t.textStrong,
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  muted: { color: t.textMuted, fontSize: 12 },
  stack: { gap: 12, width: '100%' as const },
});
