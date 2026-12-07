import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { exerciseMetricDefs, type DashboardPoint, type DateRange, type ProgressExerciseRef } from '@trainerpro/shared';
import { useUnitPreferences } from '../../../store/client-preferences.store';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../../theme/theme';
import { ProgressPeriod } from './ProgressPeriod';
import { MetricCard, MetricDetailSheet } from './ProgressMetricViews';
import { adaptMetricDefs, exerciseKpisForUnits } from './progress-units';
import { useProgressDaily } from './use-progress-dashboard';

export function ExerciseProgress(props: {
  exercise: ProgressExerciseRef;
  range: DateRange;
  onRange: (range: DateRange) => void;
  historyFrom?: string | null;
}): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const units = useUnitPreferences();
  const query = useProgressDaily(props.exercise, props.range);
  const [active, setActive] = useState<string[]>([]);
  const [detailKey, setDetailKey] = useState<string | null>(null);
  const data = query.data;
  const points: DashboardPoint[] = (data?.points ?? []).map((point) => ({ ...point }));
  const metrics = adaptMetricDefs(exerciseMetricDefs(props.exercise.exerciseType, data?.points ?? []), units);
  const kpis = exerciseKpisForUnits(
    data?.kpis,
    props.exercise.exerciseType,
    t('progressDashboard.notApplicable'),
    units.weightUnit,
  );
  const activeDetail = detailKey ? (metrics.find((m) => m.key === detailKey) ?? null) : null;
  const toggle = (key: string) => setActive((cur) => (cur.includes(key) ? cur.filter((id) => id !== key) : [...cur, key]));
  return (
    <View style={styles.stack}>
      <View style={styles.card}>
        <Text style={styles.title}>{props.exercise.name}</Text>
        <Text style={styles.muted}>{t(`mobile.client.progress.group.${props.exercise.exerciseType}`)}</Text>
        <Text style={styles.muted}>{t('progressDashboard.globalScope')}</Text>
        <ProgressPeriod historyFrom={props.historyFrom} onChange={props.onRange} range={props.range} />
      </View>
      {query.isLoading ? <ActivityIndicator color={theme.accentText} /> : null}
      {query.isError || (data && !data.points.length) ? (
        <Text style={styles.muted}>{t('progressDashboard.noData')}</Text>
      ) : null}
      {data ? (
        <>
          <View style={styles.row}>
            {(
              [
                ['maxWeightKg', 'maxWeight', styles.weightBox, styles.weightLabel, styles.weightValue],
                ['recordE1rm', 'estimatedPr', styles.prBox, styles.prLabel, styles.prValue],
                ['validSessions', 'times', styles.timesBox, styles.timesLabel, styles.timesValue],
              ] as const
            ).map(([key, label, box, labelStyle, valueStyle]) => (
              <View key={key} style={box}>
                <Text style={labelStyle}>{t(`mobile.client.progress.${label}`)}</Text>
                <Text style={valueStyle}>{kpis.find((kpi) => kpi.key === key)?.value}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.muted}>{t('progressDashboard.openMetrics')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {metrics.map((metric) => (
              <Pressable
                key={metric.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active.includes(metric.key) }}
                onPress={() => toggle(metric.key)}
                style={[styles.chip, active.includes(metric.key) && styles.chipOn]}
              >
                <Text style={[styles.chipText, active.includes(metric.key) && styles.chipTextOn]}>
                  {t(`progressDashboard.${metric.key}`)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          {active.map((key) => {
            const metric = metrics.find((m) => m.key === key);
            return metric ? (
              <MetricCard
                key={key}
                metric={metric}
                onClose={() => toggle(key)}
                onDetail={() => setDetailKey(metric.key)}
                points={points}
                scope={{}}
              />
            ) : null;
          })}
        </>
      ) : null}
      {activeDetail ? (
        <MetricDetailSheet
          daily={data?.points}
          metric={activeDetail}
          onClose={() => setDetailKey(null)}
          points={points}
          scope={{}}
          title={props.exercise.name}
        />
      ) : null}
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  card: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusXl,
    borderWidth: 1,
    gap: 8,
    padding: 14,
    width: '100%' as const,
  },
  chip: {
    backgroundColor: t.bgCard,
    borderColor: t.borderStrong,
    borderRadius: t.radiusFull,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipOn: { backgroundColor: t.accent, borderColor: t.accent },
  chipText: { color: t.textStrong, fontSize: 12, fontWeight: '700' as const },
  chipTextOn: { color: t.textOnNavy },
  chips: { gap: 8 },
  prBox: { backgroundColor: t.accentSoft, borderRadius: t.radiusLg, flex: 1, gap: 4, padding: 10 },
  prLabel: {
    color: t.accentText,
    fontSize: 10,
    fontWeight: '800' as const,
    textAlign: 'center' as const,
    textTransform: 'uppercase' as const,
  },
  prValue: { color: t.accentDark, fontSize: 16, fontWeight: '800' as const, textAlign: 'center' as const },
  timesBox: { backgroundColor: t.emeraldSoft, borderRadius: t.radiusLg, flex: 1, gap: 4, padding: 10 },
  timesLabel: {
    color: t.success,
    fontSize: 10,
    fontWeight: '800' as const,
    textAlign: 'center' as const,
    textTransform: 'uppercase' as const,
  },
  timesValue: { color: t.success, fontSize: 16, fontWeight: '800' as const, textAlign: 'center' as const },
  weightBox: { backgroundColor: t.bgSoft, borderRadius: t.radiusLg, flex: 1, gap: 4, padding: 10 },
  weightLabel: {
    color: t.textMuted,
    fontSize: 10,
    fontWeight: '800' as const,
    textAlign: 'center' as const,
    textTransform: 'uppercase' as const,
  },
  weightValue: { color: t.textStrong, fontSize: 16, fontWeight: '800' as const, textAlign: 'center' as const },
  muted: { color: t.textMuted, fontSize: 12 },
  row: { flexDirection: 'row' as const, gap: 8, width: '100%' as const },
  stack: { gap: 12, width: '100%' as const },
  title: { color: t.textStrong, fontSize: 18, fontWeight: '800' as const },
});
