import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import {
  dayChips,
  orderedWeekdayKeys,
  workoutChipTone,
  type DayChip,
  type DayData,
  type GridCell,
} from './client-calendar.helpers';
import type { WeekStartDay } from '../../features/timers/rest-sound.types';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { getCalendarFixedColors } from './calendar-fixed-colors';

type MonthHeaderProps = {
  label: string;
  onBack?: () => void;
  onNext: () => void;
  onPrev: () => void;
};

export function MonthHeader({ label, onBack, onNext, onPrev }: MonthHeaderProps): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.monthHeader}>
      {onBack ? (
        <Pressable accessibilityLabel={t('client.calendar.detail.close')} onPress={onBack}>
          <Text style={styles.navBtn}>{'←'}</Text>
        </Pressable>
      ) : null}
      <Text style={styles.monthLabel}>{label}</Text>
      <View style={styles.monthNav}>
        <Pressable accessibilityLabel={t('client.calendar.nav.prev')} onPress={onPrev}>
          <Text style={styles.navBtn}>{'‹'}</Text>
        </Pressable>
        <Pressable accessibilityLabel={t('client.calendar.nav.next')} onPress={onNext}>
          <Text style={styles.navBtn}>{'›'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function WeekdayHeader({ weekStart }: { weekStart: WeekStartDay }): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const keys = orderedWeekdayKeys(weekStart);
  return (
    <View style={styles.weekdayRow}>
      {keys.map((d) => (
        <Text key={d} style={styles.weekdayLabel}>
          {t(`client.calendar.weekday.${d}`)}
        </Text>
      ))}
    </View>
  );
}

type DayCellProps = {
  cell: GridCell;
  data: DayData | undefined;
  isToday: boolean;
  onPress: (dateStr: string) => void;
};

function chipBgMap(theme: MobileTheme, isDark: boolean): Record<DayChip['kind'], string> {
  const fixed = getCalendarFixedColors(isDark);
  return {
    call: fixed.call,
    notes: fixed.coachNote,
    rest: theme.accentSoft,
    test: fixed.testChipBg,
    workout: theme.accent,
  };
}

function chipStyle(chip: DayChip, data: DayData | undefined, theme: MobileTheme, isDark: boolean) {
  if (chip.kind !== 'workout') return { backgroundColor: chipBgMap(theme, isDark)[chip.kind] };
  return workoutChipTone(chip.color ?? data?.workoutColor, chip.done === true, isDark);
}

function chipLabel(chip: DayChip, t: (key: string, options?: Record<string, unknown>) => string): string {
  if (chip.extra) return t('client.calendar.chip.more', { count: chip.extra });
  if (chip.kind === 'rest') return t('client.calendar.chip.rest');
  if (chip.kind === 'call') return t('client.calendar.chip.call');
  if (chip.kind === 'notes') return t('client.calendar.chip.notes');
  if (chip.kind === 'test') return chip.text || t('client.calendar.chip.test');
  return chip.text || t('client.calendar.chip.workout');
}

export function DayCell({ cell, data, isToday, onPress }: DayCellProps): React.JSX.Element {
  const { t } = useTranslation();
  const { isDark, theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const chips = cell.isCurrentMonth ? dayChips(data) : [];
  return (
    <Pressable onPress={() => onPress(cell.dateStr)} style={[styles.cell, !cell.isCurrentMonth && styles.cellOutside]}>
      <Text style={[styles.cellText, !cell.isCurrentMonth && styles.cellDim, isToday && styles.cellToday]}>
        {String(cell.date.getDate())}
      </Text>
      {chips.map((chip, index) => (
        <Text
          key={`${chip.kind}-${String(index)}`}
          numberOfLines={1}
          style={[styles.chip, chipStyle(chip, data, theme, isDark), chip.kind === 'rest' && styles.chipRest]}
        >
          {chipLabel(chip, t)}
        </Text>
      ))}
    </Pressable>
  );
}

export function CalendarLegend(): React.JSX.Element {
  const { t } = useTranslation();
  const { isDark, theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const bg = chipBgMap(theme, isDark);
  const items: Array<{ color: string; label: string }> = [
    { color: bg.test, label: t('client.calendar.chip.test') },
    { color: bg.workout, label: t('client.calendar.chip.workout') },
    { color: bg.rest, label: t('client.calendar.chip.rest') },
    { color: bg.call, label: t('client.calendar.chip.call') },
    { color: bg.notes, label: t('client.calendar.chip.notes') },
  ];
  return (
    <View style={styles.legend}>
      {items.map((item) => (
        <View key={item.label} style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: item.color }]} />
          <Text style={styles.legendLabel}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

type MonthGridProps = {
  cells: GridCell[];
  dayData: Map<string, DayData>;
  onSelectDay: (dateStr: string) => void;
  todayStr: string;
  weekStart?: WeekStartDay;
};

export const MONTH_CELL_MIN_HEIGHT = 78;
export const MONTH_ROW_GAP = 4;

export function chunkCalendarWeeks(cells: GridCell[]): GridCell[][] {
  const weeks: GridCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

export function monthGridMinHeight(weekCount: number): number {
  return Math.max(0, weekCount) * (MONTH_CELL_MIN_HEIGHT + MONTH_ROW_GAP);
}

export function MonthGrid({ cells, dayData, onSelectDay, todayStr, weekStart = 'mon' }: MonthGridProps): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const weeks = chunkCalendarWeeks(cells);
  return (
    <View>
      <WeekdayHeader weekStart={weekStart} />
      <View style={[styles.grid, { minHeight: monthGridMinHeight(weeks.length) }]} testID="calendar-month-grid">
        {weeks.map((week) => (
          <View key={week[0]?.dateStr ?? 'week'} style={styles.weekRow}>
            {week.map((cell) => (
              <DayCell
                key={cell.dateStr}
                cell={cell}
                data={dayData.get(cell.dateStr)}
                isToday={cell.dateStr === todayStr}
                onPress={onSelectDay}
              />
            ))}
          </View>
        ))}
      </View>
      <CalendarLegend />
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  cell: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: 8,
    borderWidth: 1,
    boxSizing: 'border-box' as const,
    flex: 1,
    gap: 2,
    minHeight: MONTH_CELL_MIN_HEIGHT,
    minWidth: 0,
    overflow: 'hidden' as const,
    padding: 3,
  },
  cellDim: { color: t.textMuted },
  cellOutside: { backgroundColor: 'transparent', borderColor: 'transparent' },
  cellText: { color: t.textStrong, fontSize: 14, fontWeight: '500' as const },
  cellToday: { fontWeight: '700' as const, textDecorationLine: 'underline' as const },
  chip: {
    borderRadius: 4,
    color: t.textOnNavy,
    fontSize: 8,
    fontWeight: '700' as const,
    overflow: 'hidden' as const,
    paddingHorizontal: 2,
  },
  chipRest: { color: t.accentText },
  grid: { flexDirection: 'column' as const },
  weekRow: {
    flexDirection: 'row' as const,
    gap: 2,
    marginBottom: MONTH_ROW_GAP,
    minHeight: MONTH_CELL_MIN_HEIGHT,
  },
  legend: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 10, paddingHorizontal: 8, paddingTop: 8 },
  legendDot: { borderRadius: 4, height: 8, width: 8 },
  legendItem: { alignItems: 'center' as const, flexDirection: 'row' as const, gap: 4 },
  legendLabel: { color: t.textStrong, fontSize: 11, fontWeight: '600' as const },
  monthHeader: {
    alignItems: 'center' as const,
    flexDirection: 'row' as const,
    gap: 8,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  monthLabel: { color: t.textStrong, fontSize: 16, fontWeight: '600' as const },
  monthNav: { flexDirection: 'row' as const },
  navBtn: { color: t.accentText, fontSize: 24, paddingHorizontal: 12 },
  weekdayLabel: {
    color: t.textMuted,
    flexGrow: 0,
    flexShrink: 0,
    fontSize: 12,
    maxWidth: '14.28%' as const,
    minWidth: 0,
    textAlign: 'center' as const,
    width: '14.28%' as const,
  },
  weekdayRow: { flexDirection: 'row' as const, marginBottom: 4 },
});
