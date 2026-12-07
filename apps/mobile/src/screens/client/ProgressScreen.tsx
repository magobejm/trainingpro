import React, { useMemo, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { BarsChart, SummaryStrip } from '@trainerpro/ui';
import '../../i18n';
import { useProgressOverviewQuery } from '../../data/hooks/useProgressQuery';
import type { ProgressMode } from '../../shell/client/client-shell.constants';
import { OverlayBackHeader } from '../../shell/client/client-shell.primitives';
import { useUnitPreferences } from '../../store/client-preferences.store';
import { useScreenStyles } from '../../theme/sessionStyles';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { kgToDisplayWeight, weightUnitLabel, type WeightUnit } from '../../utils/units';
import { ClientRecordsPanel } from './ClientRecordsPanel';

const SPINNER_SIZE = 'small' as const;

type ProgressScreenProps = {
  mode?: ProgressMode;
  onClose: () => void;
};

export function ProgressScreen(props: ProgressScreenProps): React.JSX.Element {
  const mode = props.mode ?? 'progress';
  const vm = useProgressViewModel(mode);
  return <ProgressView mode={mode} onClose={props.onClose} {...vm} />;
}

function useProgressViewModel(mode: ProgressMode) {
  const { t } = useTranslation();
  const { weightUnit } = useUnitPreferences();
  const range = useMemo(() => buildRange(mode), [mode]);
  const query = useProgressOverviewQuery({ from: range.from, to: range.to });
  const summaryItems = useMemo(() => buildSummary(query.data, t, weightUnit), [query.data, t, weightUnit]);
  const strengthBars = useMemo(() => buildStrengthBars(query.data, weightUnit), [query.data, weightUnit]);
  const cardioBars = useMemo(() => buildCardioBars(query.data), [query.data]);
  return { cardioBars, query, strengthBars, summaryItems, t };
}

type ViewModel = ReturnType<typeof useProgressViewModel> & { mode: ProgressMode; onClose: () => void };

function ProgressView(props: ViewModel) {
  const screen = useScreenStyles();
  const styles = useThemedStyles(createStyles);
  const titleKey = props.mode === 'volume' ? 'client.volume.title' : 'client.progress.title';
  const subtitleKey = props.mode === 'volume' ? 'client.volume.subtitle' : 'client.progress.subtitle';
  const [tab, setTab] = useState<'records' | 'summary'>('summary');
  return (
    <View style={screen.root}>
      <OverlayBackHeader onClose={props.onClose} title={props.t(titleKey)} />
      <ScrollView contentContainerStyle={styles.page}>
        <ProgressTabs onChange={setTab} t={props.t} tab={tab} />
        {tab === 'summary' ? <Text style={styles.subtitle}>{props.t(subtitleKey)}</Text> : null}
        {tab === 'records' ? <ClientRecordsPanel t={props.t} /> : <ProgressSummaryState {...props} />}
      </ScrollView>
    </View>
  );
}

function ProgressTabs(props: {
  onChange: (tab: 'records' | 'summary') => void;
  t: (key: string) => string;
  tab: 'records' | 'summary';
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.tabs}>
      <TabButton
        active={props.tab === 'summary'}
        label={props.t('client.progress.tabSummary')}
        onPress={() => props.onChange('summary')}
      />
      <TabButton
        active={props.tab === 'records'}
        label={props.t('client.progress.tabRecords')}
        onPress={() => props.onChange('records')}
      />
    </View>
  );
}

function TabButton(props: { active: boolean; label: string; onPress: () => void }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable accessibilityRole={'button'} onPress={props.onPress} style={[styles.tab, props.active && styles.tabOn]}>
      <Text style={[styles.tabText, props.active && styles.tabTextOn]}>{props.label}</Text>
    </Pressable>
  );
}

function ProgressSummaryState(props: ViewModel) {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  if (props.query.isLoading) {
    return <ActivityIndicator color={theme.accentText} size={SPINNER_SIZE} />;
  }
  if (props.query.isError) {
    return <Text style={styles.info}>{props.t('client.progress.error')}</Text>;
  }
  return (
    <View style={styles.stack}>
      <SummaryStrip items={props.summaryItems} />
      <BarsChart
        bars={props.strengthBars}
        emptyLabel={props.t('client.progress.empty')}
        title={props.t('client.progress.strengthChart')}
      />
      <BarsChart
        bars={props.cardioBars}
        emptyLabel={props.t('client.progress.empty')}
        title={props.t('client.progress.cardioChart')}
      />
    </View>
  );
}

function buildSummary(data: ReturnType<typeof useProgressOverviewQuery>['data'], t: TFunction, weightUnit: WeightUnit) {
  const volumeKg = (data?.strengthWeekly ?? []).reduce((sum, point) => sum + (point.volumeKg ?? 0), 0);
  const volume = kgToDisplayWeight(volumeKg, weightUnit) ?? 0;
  const duration = (data?.cardioWeekly ?? []).reduce((sum, point) => sum + (point.totalDurationSeconds ?? 0), 0);
  const srpe = (data?.srpeWeekly ?? []).reduce((sum, point) => sum + (point.totalSrpe ?? 0), 0);
  return [
    {
      id: 'volume',
      label: t('client.progress.kpi.volumeUnit', { unit: weightUnitLabel(weightUnit) }),
      value: `${Math.round(volume)}`,
    },
    { id: 'duration', label: t('client.progress.kpi.timeMin'), value: `${Math.round(duration / 60)}` },
    { id: 'srpe', label: t('client.progress.kpi.srpe'), value: `${Math.round(srpe)}` },
  ];
}

function buildStrengthBars(data: ReturnType<typeof useProgressOverviewQuery>['data'], weightUnit: WeightUnit) {
  return (data?.strengthWeekly ?? []).flatMap((point) =>
    point.volumeKg === null
      ? []
      : [
          {
            id: `${point.weekStart}-${point.muscleGroup}`,
            label: point.muscleGroup.slice(0, 3).toUpperCase(),
            value: kgToDisplayWeight(point.volumeKg, weightUnit) ?? point.volumeKg,
          },
        ],
  );
}

function buildCardioBars(data: ReturnType<typeof useProgressOverviewQuery>['data']) {
  return (data?.cardioWeekly ?? []).flatMap((point) =>
    point.totalDurationSeconds === null
      ? []
      : [
          {
            id: `${point.weekStart}-${point.methodType}`,
            label: point.methodType.slice(0, 3).toUpperCase(),
            value: point.totalDurationSeconds / 60,
          },
        ],
  );
}

function buildRange(mode: ProgressMode) {
  const to = new Date();
  const from = new Date(to);
  const days = mode === 'volume' ? 28 : 56;
  from.setDate(from.getDate() - days);
  return { from: toDateString(from), to: toDateString(to) };
}

function toDateString(input: Date): string {
  return input.toISOString().slice(0, 10);
}

const createStyles = (t: MobileTheme) => ({
  info: {
    color: t.textMuted,
    fontSize: 14,
    width: '100%' as const,
  },
  page: {
    alignItems: 'center' as const,
    gap: 12,
    padding: 16,
  },
  stack: {
    gap: 12,
    width: '100%' as const,
  },
  tabs: { flexDirection: 'row' as const, gap: 8, width: '100%' as const },
  tab: { backgroundColor: t.bgCard, borderRadius: t.radiusFull, paddingHorizontal: 14, paddingVertical: 8 },
  tabOn: { backgroundColor: t.accentSoft },
  tabText: { color: t.textStrong, fontWeight: '700' as const },
  tabTextOn: { color: t.accentText },
  subtitle: {
    color: t.textMuted,
    fontSize: 14,
    width: '100%' as const,
  },
});
