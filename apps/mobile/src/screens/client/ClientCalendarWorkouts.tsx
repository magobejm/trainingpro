import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { weekdayName } from '@trainerpro/shared';
import '../../i18n';
import { usePrefetchSession } from '../../data/hooks/useTodaySession';
import type { DayData, DayWorkout, PlanDayView } from './client-calendar.helpers';
import { WorkoutSkipActions } from './client-calendar-skip';
import { formatLocalDate } from './routine-schedule.utils';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = {
  data: DayData | undefined;
  dateStr: string;
  exerciseCountFor: (planDayId: string | null, dateStr?: string) => number | null;
  onOpenPlanDay: (planDayId: string, view: PlanDayView) => void;
  onOpenSession?: (sessionId: string) => void;
};

export function CalendarWorkoutList(props: Props): React.JSX.Element {
  const { i18n, t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const workouts = props.data?.workouts ?? [];
  if (workouts.length === 0) {
    return (
      <View style={styles.block}>
        <Text style={styles.title}>{t('client.calendar.detail.rest')}</Text>
        <Text style={styles.hint}>{t('client.calendar.detail.restHint')}</Text>
      </View>
    );
  }
  return (
    <View style={styles.block}>
      {workouts.map((workout) => (
        <WorkoutRow
          count={props.exerciseCountFor(workout.planDayId, props.dateStr)}
          dateStr={props.dateStr}
          key={`${props.dateStr}:${workout.planDayId ?? workout.sessionId ?? workout.title}`}
          language={i18n.language}
          onOpenPlanDay={props.onOpenPlanDay}
          onOpenSession={props.onOpenSession}
          t={t}
          todayStr={formatLocalDate(new Date())}
          workout={workout}
        />
      ))}
    </View>
  );
}

function WorkoutRow(props: {
  count: number | null;
  dateStr: string;
  language: string;
  onOpenPlanDay: (planDayId: string, view: PlanDayView) => void;
  onOpenSession?: (sessionId: string) => void;
  t: (key: string, options?: Record<string, unknown>) => string;
  todayStr: string;
  workout: DayWorkout;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const title = props.workout.title || props.t('client.calendar.chip.workout');
  usePrefetchSession(props.onOpenSession && props.workout.done ? props.workout.sessionId : null);
  return (
    <View style={styles.row}>
      <Pressable
        disabled={!props.workout.planDayId}
        onPress={() => {
          if (props.workout.planDayId) {
            props.onOpenPlanDay(props.workout.planDayId, {
              on: props.dateStr,
              outcome: props.workout.outcome,
              performed: props.workout.done,
              sessionId: props.workout.sessionId,
              skipReason: props.workout.skipReason,
            });
          }
        }}
      >
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.hint}>
          {props.workout.planDayId
            ? props.t('client.calendar.detail.openWorkout')
            : props.t('client.calendar.detail.sessionSummary')}
        </Text>
        {props.count != null ? (
          <Text style={styles.meta}>{props.t('client.calendar.detail.exerciseCount', { count: props.count, title })}</Text>
        ) : null}
        <WorkoutStatus
          language={props.language}
          t={props.t}
          workout={props.workout}
          dateStr={props.dateStr}
          todayStr={props.todayStr}
        />
      </Pressable>
      <WorkoutSkipActions
        dateStr={props.dateStr}
        onOpenSession={props.onOpenSession}
        t={props.t}
        todayStr={props.todayStr}
        workout={props.workout}
      />
      {props.workout.done && props.workout.sessionId && props.onOpenSession ? (
        <Pressable onPress={() => props.onOpenSession?.(props.workout.sessionId!)} style={styles.sessionButton}>
          <Text style={styles.sessionButtonText}>{props.t('client.calendar.detail.viewSession')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function statusLabel(outcome: DayWorkout['outcome'], t: Translate): string | null {
  if (outcome === 'done') return t('client.calendar.workout.done');
  if (outcome === 'incomplete') return t('client.calendar.workout.incomplete');
  if (outcome === 'skipped') return t('client.calendar.workout.skipped');
  return t('training.outcome.' + (outcome ?? 'pending'));
}

type Translate = (key: string, options?: Record<string, unknown>) => string;

function WorkoutStatus(props: {
  language: string;
  dateStr: string;
  todayStr: string;
  t: (key: string, options?: Record<string, unknown>) => string;
  workout: DayWorkout;
}): React.JSX.Element | null {
  const styles = useThemedStyles(createStyles);
  const label = statusLabel(props.workout.outcome, props.t);
  if (!label && !props.workout.skipReason) return null;
  return (
    <View>
      {label ? <Text style={styles.meta}>{label}</Text> : null}
      {props.workout.outcome === 'pending' && props.dateStr < props.todayStr ? (
        <Text style={styles.meta}>{props.t('training.overdue')}</Text>
      ) : null}
      {props.workout.outcome === 'skipped' && props.workout.skipReason ? (
        <Text style={styles.meta}>{props.workout.skipReason}</Text>
      ) : null}
      {props.workout.shift && props.workout.originDate ? (
        <Text style={styles.meta}>
          {props.t(`client.calendar.workout.${props.workout.shift}`, {
            day: weekdayName(props.workout.originDate, props.language),
          })}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  block: { gap: 12 },
  hint: { color: t.accentText, fontSize: 13 },
  meta: { color: t.textStrong, fontSize: 13, fontWeight: '600' as const },
  row: { gap: 6 },
  sessionButton: {
    alignItems: 'center' as const,
    alignSelf: 'flex-start' as const,
    backgroundColor: t.accentSoft,
    borderRadius: 10,
    justifyContent: 'center' as const,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  sessionButtonText: { color: t.accentText, fontSize: 15, fontWeight: '700' as const },
  title: { color: t.textStrong, fontSize: 22, fontWeight: '800' as const },
});
