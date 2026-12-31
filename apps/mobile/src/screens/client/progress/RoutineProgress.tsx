import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import {
  cycleChartPoints,
  formatMetric,
  routineMetricDefs,
  selectedAdherence,
  type ProgressRoutineCycle,
} from '@trainerpro/shared';
import { useUnitPreferences } from '../../../store/client-preferences.store';
import { formatClientProgressRange, formatClientProgressTitle } from '../client-display-format';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../../theme/theme';
import { MetricCard, MetricDetailSheet } from './ProgressMetricViews';
import { adaptMetricDefs } from './progress-units';
import { useProgressRoutine } from './use-progress-dashboard';

const SLIDE = 'slide' as const;

export function RoutineProgress(props: { assignmentId: string }): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const units = useUnitPreferences();
  const query = useProgressRoutine(props.assignmentId);
  const [selected, setSelected] = useState<number[] | null>(null);
  const [picking, setPicking] = useState(false);
  const [detailKey, setDetailKey] = useState<string | null>(null);
  const routine = query.data?.routine;
  const cycles = query.data?.cycles ?? [];
  const metrics = adaptMetricDefs(routineMetricDefs, units);
  const activeDetail = detailKey ? (metrics.find((m) => m.key === detailKey) ?? null) : null;
  useEffect(() => setSelected(null), [props.assignmentId]);
  if (query.isLoading) return <ActivityIndicator color={theme.accentText} />;
  if (query.isError || !routine) return <Text style={styles.muted}>{t('progressDashboard.noData')}</Text>;
  const chosen = selected ?? cycles.map((c) => c.index);
  const compare = chosen.length > 1;
  const points = cycleChartPoints(cycles, chosen, compare);
  const adherence = selectedAdherence(cycles, chosen);
  const cycleDays = routine.cycleDays;
  const unit = cycleDays === 7 ? 'week' : 'cycle';
  const scope = { compare, cycleDays };
  return (
    <View style={styles.stack}>
      <RoutineHeader cycleDays={cycleDays} routine={routine} t={t} />
      <View style={styles.card}>
        <View style={styles.between}>
          <Text style={styles.heading}>{t(`progressDashboard.${cycleDays === 7 ? 'cycles' : 'otherCycles'}`)}</Text>
          <Pressable
            accessibilityRole="button"
            disabled={!cycles.length}
            onPress={() => setPicking(true)}
            style={styles.compareBtn}
          >
            <Text style={styles.compareText}>{t(`progressDashboard.${cycleDays === 7 ? 'compare' : 'compareCycles'}`)}</Text>
          </Pressable>
        </View>
        {!cycles.length ? <Text style={styles.muted}>{t('progressDashboard.emptyCycles')}</Text> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
          {cycles.map((cycle) => (
            <CycleTile
              key={cycle.index}
              cycle={cycle}
              label={t(`progressDashboard.${unit}`, { count: cycle.index + 1 })}
              on={chosen.includes(cycle.index)}
              onPress={() => setSelected([cycle.index])}
            />
          ))}
        </ScrollView>
      </View>
      <AdherenceCard adherence={adherence} />
      {metrics.map((metric) => (
        <MetricCard
          key={metric.key}
          metric={metric}
          onDetail={() => setDetailKey(metric.key)}
          points={points}
          scope={scope}
        />
      ))}
      {activeDetail ? (
        <MetricDetailSheet
          metric={activeDetail}
          onClose={() => setDetailKey(null)}
          points={points}
          scope={scope}
          title={formatClientProgressTitle(routine.name)}
        />
      ) : null}
      {picking ? (
        <CyclePicker
          cycles={cycles}
          initial={chosen}
          label={(index) => t(`progressDashboard.${unit}`, { count: index + 1 })}
          onClose={() => setPicking(false)}
          onConfirm={(next) => {
            setSelected(next);
            setPicking(false);
          }}
        />
      ) : null}
    </View>
  );
}

function AdherenceCard(props: { adherence: ReturnType<typeof selectedAdherence> }) {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const { adherence } = props;
  return (
    <View style={styles.card}>
      <View style={styles.between}>
        <Text style={[styles.heading, styles.flex]}>
          {`${t('progressDashboard.adherence')} • ${formatMetric(adherence.percent ?? 0, '%')}`}
        </Text>
        <Text style={styles.adherenceCount}>{`${adherence.done} de ${adherence.planned} sesiones`}</Text>
      </View>
      <Text style={styles.text}>{t('progressDashboard.adherenceDetail', adherence)}</Text>
      <View style={styles.bar}>
        <View style={[styles.barFill, { width: `${Math.min(100, adherence.percent ?? 0)}%` }]} />
      </View>
      <Text style={styles.note}>{t('progressDashboard.adherenceToday')}</Text>
    </View>
  );
}

function RoutineHeader(props: {
  cycleDays: number;
  routine: { active: boolean; from: string; name: string; objectives: string[]; to: string | null };
  t: (key: string, options?: Record<string, string | number>) => string;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.card}>
      <View style={styles.between}>
        <Text style={[styles.title, styles.flex]}>{formatClientProgressTitle(props.routine.name)}</Text>
        <Text style={props.routine.active ? styles.active : styles.muted}>
          {props.t(`progressDashboard.${props.routine.active ? 'active' : 'past'}`)}
        </Text>
      </View>
      <Text style={styles.muted}>
        {formatClientProgressRange(
          props.routine.from,
          props.routine.to ?? props.t(`progressDashboard.${props.routine.active ? 'ongoing' : 'unknownEnd'}`),
        )}
      </Text>
      <Text style={styles.muted}>
        {`${props.t('progressDashboard.objectives')}: ${props.routine.objectives.join(', ') || props.t('progressDashboard.noObjective')}`}
      </Text>
      <Text style={styles.muted}>{props.t('progressDashboard.cycleDays', { count: props.cycleDays })}</Text>
    </View>
  );
}

function CycleTile(props: { cycle: ProgressRoutineCycle; label: string; on: boolean; onPress: () => void }) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: props.on }}
      onPress={props.onPress}
      style={[styles.tile, props.on && styles.tileOn]}
    >
      <Text style={styles.heading}>{props.label}</Text>
      <Text style={styles.muted}>{formatClientProgressRange(props.cycle.from, props.cycle.to)}</Text>
    </Pressable>
  );
}

function CyclePicker(props: {
  cycles: ProgressRoutineCycle[];
  initial: number[];
  label: (index: number) => string;
  onClose: () => void;
  onConfirm: (selected: number[]) => void;
}) {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const [draft, setDraft] = useState<number[]>(props.initial);
  const toggle = (index: number) =>
    setDraft((cur) => (cur.includes(index) ? cur.filter((i) => i !== index) : [...cur, index]));
  return (
    <Modal animationType={SLIDE} onRequestClose={props.onClose} visible>
      <View style={styles.sheet}>
        <Text style={styles.title}>{t('progressDashboard.compare')}</Text>
        <ScrollView contentContainerStyle={styles.stack}>
          {props.cycles.map((cycle) => (
            <Pressable
              key={cycle.index}
              accessibilityRole="button"
              accessibilityState={{ selected: draft.includes(cycle.index) }}
              onPress={() => toggle(cycle.index)}
              style={[styles.tile, styles.tileWide, draft.includes(cycle.index) && styles.tileOn]}
            >
              <Text style={styles.heading}>{props.label(cycle.index)}</Text>
              <Text style={styles.muted}>{formatClientProgressRange(cycle.from, cycle.to)}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.between}>
          <Pressable onPress={() => setDraft(props.cycles.map((c) => c.index))} style={styles.compareBtn}>
            <Text style={styles.compareText}>{t('progressDashboard.selectAll')}</Text>
          </Pressable>
          <Pressable onPress={props.onClose} style={styles.compareBtn}>
            <Text style={styles.compareText}>{t('progressDashboard.cancel')}</Text>
          </Pressable>
          <Pressable
            disabled={!draft.length}
            onPress={() => props.onConfirm([...draft].sort((a, b) => a - b))}
            style={[styles.confirmBtn, !draft.length && styles.disabled]}
          >
            <Text style={styles.confirmText}>{t('progressDashboard.confirm')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (t: MobileTheme) => ({
  active: { color: t.success, fontSize: 12, fontWeight: '800' as const },
  adherenceCount: { color: t.success, fontSize: 13, fontWeight: '800' as const },
  bar: { backgroundColor: t.border, borderRadius: 6, height: 10, overflow: 'hidden' as const, width: '100%' as const },
  barFill: { backgroundColor: t.emerald, height: 10 },
  between: {
    alignItems: 'center' as const,
    flexDirection: 'row' as const,
    gap: 8,
    justifyContent: 'space-between' as const,
  },
  card: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusXl,
    borderWidth: 1,
    gap: 8,
    padding: 14,
    width: '100%' as const,
  },
  carousel: { gap: 8 },
  compareBtn: { backgroundColor: t.accentSoft, borderRadius: t.radiusMd, paddingHorizontal: 12, paddingVertical: 8 },
  compareText: { color: t.accentText, fontSize: 12, fontWeight: '800' as const },
  confirmBtn: { backgroundColor: t.accent, borderRadius: t.radiusMd, paddingHorizontal: 14, paddingVertical: 8 },
  confirmText: { color: t.textOnNavy, fontSize: 12, fontWeight: '800' as const },
  disabled: { opacity: 0.4 },
  flex: { flex: 1 },
  heading: { color: t.textStrong, fontSize: 14, fontWeight: '800' as const },
  muted: { color: t.textMuted, fontSize: 12 },
  note: { color: t.textMuted, fontSize: 11, lineHeight: 16 },
  sheet: { backgroundColor: t.bgSoft, flex: 1, gap: 12, padding: 16, paddingTop: 56 },
  stack: { gap: 12, width: '100%' as const },
  text: { color: t.textStrong, fontSize: 13 },
  tile: {
    backgroundColor: t.bgCard,
    borderColor: t.borderStrong,
    borderRadius: t.radiusLg,
    borderWidth: 1,
    gap: 2,
    minWidth: 150,
    opacity: 0.8,
    padding: 10,
  },
  tileOn: { backgroundColor: t.accentSoft, borderColor: t.accent, borderWidth: 2, opacity: 1 },
  tileWide: { width: '100%' as const },
  title: { color: t.textStrong, fontSize: 18, fontWeight: '800' as const },
});
