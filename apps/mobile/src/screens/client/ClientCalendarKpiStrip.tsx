import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import type { ClientCalendarSummary } from '../../data/hooks/useClientCalendar';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

type KpiItemProps = {
  label: string;
  value: string;
};

function KpiItem({ label, value }: KpiItemProps): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.item}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

type KpiStripProps = {
  data: ClientCalendarSummary;
};

export function KpiStrip({ data }: KpiStripProps): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const motivation = typeof data.avgMotivation === 'number' ? data.avgMotivation.toFixed(1) : '—';
  return (
    <View style={styles.container}>
      <KpiItem label={t('client.calendar.kpi.completed')} value={String(data.completedDays)} />
      <KpiItem label={t('client.calendar.kpi.streak')} value={String(data.currentStreakWeeks)} />
      <KpiItem label={t('client.calendar.kpi.motivation')} value={motivation} />
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  container: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusMd,
    borderWidth: 1,
    flexDirection: 'row' as const,
    justifyContent: 'space-around' as const,
    marginHorizontal: 12,
    marginVertical: 8,
    paddingVertical: 12,
  },
  item: { alignItems: 'center' as const },
  label: { color: t.textMuted, fontSize: 11, marginTop: 2, textAlign: 'center' as const },
  value: { color: t.textStrong, fontSize: 22, fontWeight: '700' as const },
});
