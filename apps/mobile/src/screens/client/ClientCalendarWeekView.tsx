import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import type { ClientCalendarSummary } from '../../data/hooks/useClientCalendar';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { getCalendarFixedColors } from './calendar-fixed-colors';
import { ClientNoteEditor } from './ClientCalendarDayDetail';
import { CalendarCallPanel } from './ClientCalendarCallPanel';
import { KpiStrip } from './ClientCalendarKpiStrip';
import { orderedWeekdayKeys, weekDayLabel, type DayData, type PlanDayView } from './client-calendar.helpers';
import type { WeekStartDay } from '../../features/timers/rest-sound.types';
import { CalendarWorkoutList } from './ClientCalendarWorkouts';

type Props = {
  data: DayData | undefined;
  dayData: Map<string, DayData>;
  exerciseCountFor: (planDayId: string | null, dateStr?: string) => number | null;
  onOpenPlanDay: (planDayId: string, view: PlanDayView) => void;
  onOpenSession: (sessionId: string) => void;
  onOpenTest: (scheduleId: string) => void;
  onSelectDate: (date: Date) => void;
  selectedDate: Date;
  summary: ClientCalendarSummary | undefined;
  todayStr: string;
  week: Date[];
  weekStart?: WeekStartDay;
};

export function CalendarWeekView(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const { isDark } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const fixed = getCalendarFixedColors(isDark);
  const weekdayKeys = orderedWeekdayKeys(props.weekStart);
  const dateKey = formatKey(props.selectedDate);
  const [notesOpen, toggleNotes] = useRememberedOpen(dateKey, Boolean(props.data?.clientNote));
  const [callOpen, toggleCall] = useRememberedOpen(dateKey, Boolean(props.data?.call));
  const monthName = t(`client.calendar.month.${String(props.selectedDate.getMonth() + 1)}`);
  const dateLabel = `${monthName} ${String(props.selectedDate.getDate())}`;
  const coachNotes = props.data?.coachNotes ?? [];

  return (
    <View style={styles.stack}>
      <View style={styles.dayCard}>
        <View style={styles.dayBody}>
          <Text style={styles.kicker}>{dateLabel}</Text>
          <CalendarWorkoutList
            data={props.data}
            dateStr={formatKey(props.selectedDate)}
            exerciseCountFor={props.exerciseCountFor}
            onOpenPlanDay={props.onOpenPlanDay}
            onOpenSession={props.onOpenSession}
          />
        </View>
        {props.data?.physicalTest ? (
          <Pressable
            onPress={() => props.onOpenTest(props.data!.physicalTest!.scheduleId)}
            style={[styles.testChip, { backgroundColor: fixed.testChipBg }]}
          >
            <Text style={[styles.testChipText, { color: fixed.testChipText }]}>{props.data.physicalTest.name}</Text>
          </Pressable>
        ) : null}
      </View>

      {props.data?.scheduledCall ? (
        <InfoCard
          color={fixed.call}
          lines={[t('client.calendar.detail.callWith', { time: props.data.scheduledCall.time })]}
          title={t('client.calendar.detail.callScheduled')}
        />
      ) : null}
      {coachNotes.length > 0 ? (
        <InfoCard color={fixed.coachNote} lines={coachNotes} title={t('client.calendar.detail.coachNotes')} />
      ) : null}

      <View style={styles.weekRow}>
        {props.week.map((date, index) => (
          <WeekDay
            date={date}
            isSelected={sameDay(date, props.selectedDate)}
            isToday={formatKey(date) === props.todayStr}
            key={formatKey(date)}
            label={weekDayLabel(
              props.dayData.get(formatKey(date)),
              t('client.calendar.chip.rest'),
              t('client.calendar.week.note'),
            )}
            letter={t(`client.calendar.weekday.${weekdayKeys[index] ?? 'mon'}`)}
            onPress={() => props.onSelectDate(date)}
          />
        ))}
      </View>

      {props.summary ? <KpiStrip data={props.summary} /> : null}

      <Text style={styles.panelHint}>{t('client.calendar.detail.panelsHint')}</Text>
      <Pressable onPress={toggleNotes} style={styles.panelHeader}>
        <Text style={styles.panelTitle}>{t('client.calendar.detail.myNotes')}</Text>
      </Pressable>
      {notesOpen ? <ClientNoteEditor dateStr={dateKey} initial={props.data?.clientNote ?? ''} /> : null}
      <Pressable onPress={toggleCall} style={styles.panelHeader}>
        <Text style={styles.panelTitle}>
          {t(
            props.data?.call?.status === 'pending'
              ? 'client.calendar.detail.pendingCall'
              : 'client.calendar.detail.scheduleCall',
          )}
        </Text>
      </Pressable>
      {callOpen ? <CalendarCallPanel call={props.data?.call ?? null} dateStr={dateKey} /> : null}
    </View>
  );
}

function InfoCard(props: { color: string; lines: string[]; title: string }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.infoCard, { backgroundColor: props.color }]}>
      <Text style={styles.infoTitle}>{props.title}</Text>
      {props.lines.map((line, index) => (
        <Text key={`${line}-${String(index)}`} style={styles.infoBody}>
          {line}
        </Text>
      ))}
    </View>
  );
}

function WeekDay(props: {
  date: Date;
  isSelected: boolean;
  isToday: boolean;
  label: string;
  letter: string;
  onPress: () => void;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.weekDay}>
      <Pressable onPress={props.onPress} style={[styles.weekButton, props.isSelected && styles.weekButtonSelected]}>
        <Text style={[styles.weekNumber, props.isSelected && styles.weekSelectedText]}>{String(props.date.getDate())}</Text>
        <Text style={[styles.weekLetter, props.isSelected && styles.weekSelectedText]}>{props.letter}</Text>
      </Pressable>
      <Text numberOfLines={2} style={styles.weekLabel}>
        {props.label}
      </Text>
      {props.isToday && !props.isSelected ? <View style={styles.todayDot} /> : null}
    </View>
  );
}

function useRememberedOpen(key: string, fallback: boolean): [boolean, () => void] {
  const [choice, setChoice] = useState<{ key: string; open: boolean } | null>(null);
  const open = choice?.key === key ? choice.open : fallback;
  const toggle = () => setChoice({ key, open: !open });
  return [open, toggle];
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function formatKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const createStyles = (t: MobileTheme) => ({
  dayBody: { gap: 6 },
  dayCard: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: 24,
    borderWidth: 1,
    gap: 6,
    padding: 18,
  },
  infoBody: { color: t.textOnNavy, fontSize: 15, fontWeight: '600' as const, lineHeight: 22 },
  infoCard: { borderRadius: 16, gap: 6, paddingHorizontal: 16, paddingVertical: 14 },
  infoTitle: {
    color: t.textOnNavy,
    fontSize: 12,
    fontWeight: '800' as const,
    letterSpacing: 0.4,
    textTransform: 'uppercase' as const,
  },
  kicker: {
    color: t.accentText,
    fontSize: 12,
    fontWeight: '700' as const,
    letterSpacing: 1,
    textTransform: 'uppercase' as const,
  },
  panelHeader: { backgroundColor: t.bgCard, borderColor: t.border, borderRadius: 14, borderWidth: 1, padding: 12 },
  panelHint: { color: t.textMuted, fontSize: 11, fontWeight: '700' as const, textTransform: 'uppercase' as const },
  panelTitle: { color: t.textStrong, fontSize: 13, fontWeight: '800' as const },
  stack: { gap: 12, paddingBottom: 24 },
  testChip: {
    alignSelf: 'flex-start' as const,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  testChipText: { fontSize: 12, fontWeight: '700' as const },
  todayDot: { backgroundColor: t.accentText, borderRadius: 3, height: 6, width: 6 },
  weekButton: {
    alignItems: 'center' as const,
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: 22,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center' as const,
    width: 44,
  },
  weekButtonSelected: { backgroundColor: t.accent, borderColor: t.accent },
  weekDay: { alignItems: 'center' as const, gap: 4, width: 44 },
  weekLabel: { color: t.textMuted, fontSize: 9, fontWeight: '700' as const, textAlign: 'center' as const, width: 44 },
  weekLetter: { color: t.textMuted, fontSize: 10 },
  weekNumber: { color: t.textStrong, fontSize: 14, fontWeight: '700' as const },
  weekRow: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    padding: 12,
  },
  weekSelectedText: { color: t.textOnNavy },
});
