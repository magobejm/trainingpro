import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import type { ClientRoutineDay } from '../../data/hooks/useClientRoutineQuery';
import { computeDayTypeStats, getTypeBadge } from './client-planning.helpers';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = {
  day: ClientRoutineDay;
  onPress: () => void;
};

export function PlanDayCard({ day, onPress }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const { isDark } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const stats = computeDayTypeStats(day);
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{`D${day.dayIndex}`}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.title}>{day.title}</Text>
        <Text style={styles.subtitle}>{t('client.planning.exercisesCount', { count: stats.total })}</Text>
        <View style={styles.typeRow}>
          {stats.byType.map((tc) => {
            const tone = getTypeBadge(tc.type, isDark);
            return (
              <View key={tc.type} style={[styles.typePill, { backgroundColor: tone.bg }]}>
                <Text style={[styles.typePillText, { color: tone.text }]}>{`${tone.label} ${String(tc.count)}`}</Text>
              </View>
            );
          })}
        </View>
      </View>
      <Text style={styles.chevron}>{'›'}</Text>
    </Pressable>
  );
}

const createStyles = (t: MobileTheme) => ({
  badge: {
    alignItems: 'center' as const,
    backgroundColor: t.accentSoft,
    borderColor: t.borderStrong,
    borderRadius: t.radiusSm,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center' as const,
    width: 40,
  },
  badgeText: { color: t.accentText, fontSize: 13, fontWeight: '800' as const },
  card: {
    alignItems: 'center' as const,
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusLg,
    borderWidth: 1,
    flexDirection: 'row' as const,
    gap: 12,
    marginBottom: 8,
    padding: 12,
  },
  chevron: { color: t.textMuted, fontSize: 18 },
  info: { flex: 1 },
  subtitle: { color: t.textMuted, fontSize: 11, marginTop: 2 },
  title: { color: t.textStrong, fontSize: 15, fontWeight: '700' as const },
  typePill: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  typePillText: { fontSize: 9, fontWeight: '700' as const },
  typeRow: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 4, marginTop: 6 },
});
