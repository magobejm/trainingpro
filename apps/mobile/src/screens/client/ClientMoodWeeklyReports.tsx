import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import type { ClientWellnessWeeklyReport } from '../../data/hooks/useClientWellness';
import { formatScore } from './client-mood.helpers';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = { reports: ClientWellnessWeeklyReport[] };

export function MoodWeeklyReports({ reports }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);

  if (reports.length === 0) {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('client.mood.sections.weeklyReports')}</Text>
        <Text style={styles.empty}>{t('client.mood.weeklyReport.empty')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t('client.mood.sections.weeklyReports')}</Text>
      {reports.map((report) => (
        <View key={report.id} style={styles.card}>
          <Text style={styles.weekLabel}>{t('client.mood.weeklyReport.weekOf', { date: report.weekStartDate })}</Text>
          <View style={styles.metrics}>
            <Metric label={t('client.mood.fields.mood')} value={formatScore(report.mood)} />
            <Metric label={t('client.mood.fields.energy')} value={formatScore(report.energy)} />
            <Metric label={t('client.mood.fields.sleep')} value={formatScore(report.sleepHours)} />
            <Metric label={t('client.mood.fields.adherence')} value={formatScore(report.adherencePercent)} />
          </View>
          {report.notes ? <Text style={styles.notes}>{report.notes}</Text> : null}
        </View>
      ))}
    </View>
  );
}

function Metric(props: { label: string; value: string }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{props.label}</Text>
      <Text style={styles.metricValue}>{props.value}</Text>
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  card: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusMd,
    borderWidth: 1,
    marginBottom: 8,
    padding: 14,
  },
  empty: { color: t.textMuted, fontSize: 13 },
  metric: { alignItems: 'center' as const, flex: 1 },
  metricLabel: { color: t.textMuted, fontSize: 9, textTransform: 'uppercase' as const },
  metrics: { flexDirection: 'row' as const, gap: 8, marginTop: 8 },
  metricValue: { color: t.textStrong, fontSize: 14, fontWeight: '700' as const, marginTop: 2 },
  notes: { color: t.textStrong, fontSize: 13, lineHeight: 18, marginTop: 10 },
  section: { marginTop: 20, paddingHorizontal: 16 },
  sectionTitle: {
    color: t.textMuted,
    fontSize: 12,
    fontWeight: '700' as const,
    marginBottom: 10,
    textTransform: 'uppercase' as const,
  },
  weekLabel: { color: t.accentText, fontSize: 13, fontWeight: '600' as const },
});
