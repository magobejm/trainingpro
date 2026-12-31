import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import {
  useClientCalendarEventsQuery,
  useClientCalendarSessionsQuery,
  useClientCalendarSummaryQuery,
} from '../../data/hooks/useClientCalendar';
import { useClientRoutineQuery, usePlanDaysForDates, type ClientRoutineDay } from '../../data/hooks/useClientRoutineQuery';
import { DayDetailModal } from './ClientCalendarDayDetail';
import { MonthGrid, MonthHeader } from './ClientCalendarGrid';
import { CalendarWeekView } from './ClientCalendarWeekView';
import {
  buildMonthGrid,
  buildWeekDates,
  mergeDayData,
  monthGridRangeFor,
  toDateStr,
  type DayData,
  type PlanDayView,
} from './client-calendar.helpers';
import { useClientPreferencesStore } from '../../store/client-preferences.store';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useScreenStyles } from '../../theme/sessionStyles';

type Props = {
  onClose: () => void;
  onOpenPlanDay?: (day: ClientRoutineDay, view?: PlanDayView) => void;
  onOpenSession: (sessionId: string) => void;
  onOpenTest?: (scheduleId: string) => void;
};

export function calendarScrollBottomPadding(insetBottom: number): number {
  return Math.max(96, 80 + Math.max(0, insetBottom));
}

export function ClientCalendarScreen({ onClose, onOpenPlanDay, onOpenSession, onOpenTest }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const screenStyles = useScreenStyles();
  const [showMonth, setShowMonth] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()));
  const [popupDate, setPopupDate] = useState<string | null>(null);
  const weekStart = useClientPreferencesStore((state) => state.weekStart);
  const routineQuery = useClientRoutineQuery();

  const visibleMonth = showMonth ? currentMonth : startOfMonth(selectedDate);
  const grid = useMemo(() => monthGridRangeFor(visibleMonth, weekStart), [visibleMonth, weekStart]);
  const selectedMonthStart = toDateStr(startOfMonth(selectedDate));
  const selectedMonthEnd = toDateStr(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0));

  const monthEvents = useClientCalendarEventsQuery(grid.from, grid.to);
  const monthSessions = useClientCalendarSessionsQuery(grid.from, grid.to);
  const summaryQuery = useClientCalendarSummaryQuery(selectedMonthStart, selectedMonthEnd);

  const dayData = useMemo(
    () => mergeDayData(monthEvents.data?.data ?? [], monthSessions.data ?? []),
    [monthEvents.data, monthSessions.data],
  );

  const todayStr = useMemo(() => toDateStr(new Date()), []);
  const monthName = t(`client.calendar.month.${String(currentMonth.getMonth() + 1)}`);
  const monthLabel = `${monthName} ${String(currentMonth.getFullYear())}`;
  const selectedKey = toDateStr(selectedDate);
  const selectedDay = dayData.get(selectedKey);
  const planDays = routineQuery.data?.planDays ?? [];
  // Solo se piden los días de la semana a la vista o del día abierto en el mes, no los de todo el mes.
  const requestedDates = useMemo(() => {
    if (showMonth) return new Set(popupDate ? [popupDate] : []);
    return new Set(buildWeekDates(selectedDate, weekStart).map((date) => toDateStr(date)));
  }, [popupDate, selectedDate, showMonth, weekStart]);
  const datedDays = usePlanDaysForDates(calendarPlanDayRequests(dayData, requestedDates));
  const countFor = (planDayId: string | null, dateStr?: string): number | null =>
    exerciseCountFor(planDays, planDayId, datedDays, dateStr);

  const openMonth = useCallback(() => {
    setCurrentMonth(startOfMonth(selectedDate));
    setShowMonth(true);
  }, [selectedDate]);
  const openPlanDay = useCallback(
    (planDayId: string | null | undefined, view?: PlanDayView) => {
      const dated = planDayId && view?.on ? datedDays.get(`${view.on}|${planDayId}`) : undefined;
      const day = dated ?? findPlanDay(planDays, planDayId);
      if (day) onOpenPlanDay?.(day, view);
    },
    [datedDays, onOpenPlanDay, planDays],
  );

  return (
    <View style={screenStyles.root}>
      {showMonth ? (
        <MonthHeader
          label={monthLabel}
          onBack={() => setShowMonth(false)}
          onNext={() => setCurrentMonth((month) => shiftMonth(month, 1))}
          onPrev={() => setCurrentMonth((month) => shiftMonth(month, -1))}
        />
      ) : (
        <CalendarHeaderBar onClose={onClose} onOpenMonth={openMonth} />
      )}
      <CalendarScrollBody
        bottomPadding={calendarScrollBottomPadding(insets.bottom)}
        countFor={countFor}
        currentMonth={currentMonth}
        dayData={dayData}
        onOpenPlanDay={openPlanDay}
        onOpenSession={onOpenSession}
        onOpenTest={onOpenTest}
        onSelectDate={setSelectedDate}
        onSelectDay={setPopupDate}
        selectedDate={selectedDate}
        selectedDay={selectedDay}
        showMonth={showMonth}
        summary={summaryQuery.data}
        todayStr={todayStr}
        weekStart={weekStart}
      />
      <DayPopup
        countFor={countFor}
        data={popupDate ? dayData.get(popupDate) : undefined}
        dateStr={popupDate}
        onClose={() => setPopupDate(null)}
        onOpenPlanDay={openPlanDay}
        onOpenSession={onOpenSession}
        onOpenTest={onOpenTest}
      />
    </View>
  );
}

function CalendarScrollBody(props: {
  bottomPadding: number;
  countFor: (planDayId: string | null, dateStr?: string) => number | null;
  currentMonth: Date;
  dayData: Map<string, DayData>;
  onOpenPlanDay: (planDayId: string | null | undefined, view?: PlanDayView) => void;
  onOpenSession: (sessionId: string) => void;
  onOpenTest?: (scheduleId: string) => void;
  onSelectDate: (date: Date) => void;
  onSelectDay: (dateStr: string) => void;
  selectedDate: Date;
  selectedDay: DayData | undefined;
  showMonth: boolean;
  summary: ReturnType<typeof useClientCalendarSummaryQuery>['data'];
  todayStr: string;
  weekStart: ReturnType<typeof useClientPreferencesStore.getState>['weekStart'];
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: props.bottomPadding }]}
      key={props.showMonth ? 'month' : 'week'}
      showsVerticalScrollIndicator={false}
      style={styles.scroll}
    >
      {props.showMonth ? (
        <MonthGrid
          cells={buildMonthGrid(props.currentMonth, props.weekStart)}
          dayData={props.dayData}
          onSelectDay={props.onSelectDay}
          todayStr={props.todayStr}
          weekStart={props.weekStart}
        />
      ) : (
        <CalendarWeekView
          data={props.selectedDay}
          dayData={props.dayData}
          exerciseCountFor={props.countFor}
          onOpenPlanDay={props.onOpenPlanDay}
          onOpenSession={props.onOpenSession}
          onOpenTest={(scheduleId) => props.onOpenTest?.(scheduleId)}
          onSelectDate={props.onSelectDate}
          selectedDate={props.selectedDate}
          summary={props.summary}
          todayStr={props.todayStr}
          week={buildWeekDates(props.selectedDate, props.weekStart)}
          weekStart={props.weekStart}
        />
      )}
    </ScrollView>
  );
}

function CalendarHeaderBar(props: { onClose: () => void; onOpenMonth: () => void }): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.headerBar}>
      <Pressable accessibilityLabel={t('client.calendar.detail.close')} onPress={props.onClose} style={styles.backButton}>
        <Text style={styles.backIcon}>{'←'}</Text>
      </Pressable>
      <Text style={styles.headerTitle}>{t('client.calendar.title')}</Text>
      <Pressable accessibilityLabel={t('client.calendar.openMonth')} onPress={props.onOpenMonth} style={styles.monthButton}>
        <Text style={styles.monthButtonText}>{t('client.calendar.openMonth')}</Text>
      </Pressable>
    </View>
  );
}

function DayPopup(props: {
  countFor: (planDayId: string | null, dateStr?: string) => number | null;
  data: DayData | undefined;
  dateStr: string | null;
  onClose: () => void;
  onOpenPlanDay: (planDayId: string | null | undefined, view?: PlanDayView) => void;
  onOpenSession: (sessionId: string) => void;
  onOpenTest?: (scheduleId: string) => void;
}): React.JSX.Element | null {
  if (!props.dateStr) return null;
  return (
    <DayDetailModal
      data={props.data}
      dateStr={props.dateStr}
      exerciseCountFor={props.countFor}
      onClose={props.onClose}
      onOpenPlanDay={(planDayId, view) => {
        props.onClose();
        props.onOpenPlanDay(planDayId, view);
      }}
      onOpenSession={props.onOpenSession}
      onOpenTest={(scheduleId) => {
        props.onClose();
        props.onOpenTest?.(scheduleId);
      }}
    />
  );
}

function findPlanDay(days: ClientRoutineDay[], planDayId: string | null | undefined): ClientRoutineDay | null {
  if (!planDayId) return null;
  return days.find((day) => day.id === planDayId) ?? null;
}

function calendarPlanDayRequests(dayData: Map<string, DayData>, dates: Set<string>): Array<{ id: string; on: string }> {
  const requests: Array<{ id: string; on: string }> = [];
  for (const [date, data] of dayData) {
    if (!dates.has(date)) continue;
    for (const workout of data.workouts) {
      if (workout.planDayId) requests.push({ id: workout.planDayId, on: date });
    }
  }
  return requests;
}

function exerciseCountFor(
  days: Array<{ exercises: unknown[]; id: string }>,
  planDayId: string | null,
  datedDays: Map<string, ClientRoutineDay>,
  dateStr?: string,
): number | null {
  if (!planDayId) return null;
  const dated = dateStr ? datedDays.get(`${dateStr}|${planDayId}`) : undefined;
  if (dated) return dated.exercises.length;
  const day = days.find((item) => item.id === planDayId);
  return day ? day.exercises.length : null;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function shiftMonth(month: Date, delta: number): Date {
  return new Date(month.getFullYear(), month.getMonth() + delta, 1);
}

const createStyles = (t: MobileTheme) => ({
  backButton: { padding: 8 },
  backIcon: { color: t.textStrong, fontSize: 22, fontWeight: '700' as const },
  content: { paddingBottom: 32, paddingHorizontal: 12 },
  scroll: { flex: 1, minHeight: 0 },
  headerBar: {
    alignItems: 'center' as const,
    backgroundColor: t.bgCard,
    borderBottomColor: t.border,
    borderBottomWidth: 1,
    flexDirection: 'row' as const,
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  headerTitle: { color: t.textStrong, flex: 1, fontSize: 18, fontWeight: '800' as const },
  monthButton: {
    backgroundColor: t.accentSoft,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  monthButtonText: { color: t.accentText, fontSize: 12, fontWeight: '700' as const },
});
