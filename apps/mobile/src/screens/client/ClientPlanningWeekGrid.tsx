import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import type { ClientRoutineDay } from '../../data/hooks/useClientRoutineQuery';
import { computeDayTypeStats, getTypeBadge, type WeekSlot } from './client-planning.helpers';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = {
  slots: WeekSlot[];
  onSelectDay: (day: ClientRoutineDay) => void;
};

const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

export function WeekDistributionGrid({ slots, onSelectDay }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('client.planning.weekDistribution')}</Text>
      <View style={styles.weekdayRow}>
        {WEEKDAY_KEYS.map((d) => (
          <Text key={d} style={styles.weekdayLabel}>
            {t(`client.calendar.weekday.${d}`)}
          </Text>
        ))}
      </View>
      <View style={styles.grid}>
        {slots.slice(0, 7).map((slot) => (
          <SlotCell key={slot.weekdayIndex} onSelectDay={onSelectDay} slot={slot} />
        ))}
      </View>
    </View>
  );
}

type SlotCellProps = {
  slot: WeekSlot;
  onSelectDay: (day: ClientRoutineDay) => void;
};

function SlotCell({ slot, onSelectDay }: SlotCellProps): React.JSX.Element {
  const { t } = useTranslation();
  const { isDark, theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  if (!slot.day) {
    return (
      <View style={[styles.cell, styles.cellRest]}>
        <Text style={styles.restLabel}>{t('client.planning.rest')}</Text>
      </View>
    );
  }
  const stats = computeDayTypeStats(slot.day);
  const badge = stats.dominantType ? getTypeBadge(stats.dominantType, isDark) : null;
  const bg = badge?.bg ?? theme.accentSoft;
  const textColor = badge?.text ?? theme.accentText;
  return (
    <Pressable onPress={() => onSelectDay(slot.day!)} style={[styles.cell, { backgroundColor: bg }]}>
      <Text style={[styles.cellDayNum, { color: textColor }]}>{`D${slot.day.dayIndex}`}</Text>
      <Text numberOfLines={1} style={[styles.cellName, { color: textColor }]}>
        {slot.day.title}
      </Text>
    </Pressable>
  );
}

const createStyles = (t: MobileTheme) => ({
  cell: {
    alignItems: 'center' as const,
    borderRadius: 8,
    height: 64,
    justifyContent: 'center' as const,
    paddingHorizontal: 2,
    width: '13.7%' as const,
  },
  cellDayNum: { fontSize: 13, fontWeight: '800' as const },
  cellName: {
    fontSize: 8,
    fontWeight: '700' as const,
    marginTop: 2,
    textAlign: 'center' as const,
    textTransform: 'uppercase' as const,
  },
  cellRest: { backgroundColor: t.bgSoft, borderColor: t.border, borderWidth: 1 },
  container: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusLg,
    borderWidth: 1,
    marginHorizontal: 12,
    marginTop: 12,
    padding: 12,
  },
  grid: { flexDirection: 'row' as const, justifyContent: 'space-between' as const },
  restLabel: {
    color: t.textMuted,
    fontSize: 8,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
    textTransform: 'uppercase' as const,
  },
  title: {
    color: t.textMuted,
    fontSize: 12,
    fontWeight: '700' as const,
    letterSpacing: 1,
    marginBottom: 8,
    textTransform: 'uppercase' as const,
  },
  weekdayLabel: {
    color: t.textMuted,
    fontSize: 10,
    fontWeight: '700' as const,
    textAlign: 'center' as const,
    width: '13.7%' as const,
  },
  weekdayRow: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, marginBottom: 4 },
});
