import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { type ClientPhysicalTestSchedule } from '../../data/hooks/usePhysicalTests';
import { type ClientRoutine, type ClientRoutineDay } from '../../data/hooks/useClientRoutineQuery';
import { OverlayBackHeader } from '../../shell/client/client-shell.primitives';
import { useClientShellStyles } from '../../shell/client/client-shell.styles';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { ClientNeatSection } from './ClientNeatSection';
import { formatDayExerciseCount, warmupExerciseCount } from './WorkoutWarmups';
import { humanizeRoutineName } from './routine-name.utils';
import { useRoutineScreenData } from './useRoutineScreenData';
import {
  finishedSessionId,
  formatScheduledDateLabel,
  resolveRoutineWeekSchedule,
  restDayCardSubtitle,
  scheduledWorkoutToRoutineDay,
  type ScheduledWorkout,
} from './routine-schedule.utils';

type RoutineScreenProps = {
  onClose: () => void;
  onOpenSession: (sessionId: string) => void;
  onOpenTest: (scheduleId: string) => void;
  onSelectDay: (day: ClientRoutineDay) => void;
};

export function RoutineScreen({ onClose, onOpenSession, onOpenTest, onSelectDay }: RoutineScreenProps): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const s = useClientShellStyles();
  const { completedPlanDayIds, isLoading, nextWorkout, routine, schedule, todayTest } = useRoutineScreenData();

  if (isLoading) {
    return (
      <View style={s.sidePanel}>
        <OverlayBackHeader onClose={onClose} title={t('mobile.client.routine.title')} />
        <View style={s.centered}>
          <ActivityIndicator color={theme.accentText} />
        </View>
      </View>
    );
  }

  if (!routine) {
    return (
      <View style={s.sidePanel}>
        <OverlayBackHeader onClose={onClose} title={t('mobile.client.routine.title')} />
        <View style={s.centered}>
          <Text style={s.emptyText}>{t('mobile.client.routine.empty')}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={s.sidePanel}>
      <OverlayBackHeader onClose={onClose} />
      <ScrollView contentContainerStyle={s.panelContent}>
        <RoutineHeroCard routine={routine} t={t} />
        {schedule?.mode === 'calendar' ? (
          <>
            <CalendarScheduleSections
              onOpenSession={onOpenSession}
              onOpenTest={onOpenTest}
              onSelectDay={onSelectDay}
              nextWorkout={nextWorkout}
              schedule={schedule}
              t={t}
              todayTest={todayTest}
            />
            <View style={s.routineSeparator} />
          </>
        ) : null}
        <AssignedRoutineSection
          completedPlanDayIds={completedPlanDayIds}
          days={routine.planDays}
          onOpenTest={onOpenTest}
          onSelectDay={onSelectDay}
          t={t}
          todayTest={schedule?.mode === 'calendar' ? null : todayTest}
        />
        <ClientNeatSection neats={routine.neats} />
      </ScrollView>
    </View>
  );
}

function openScheduledWorkout(
  workout: ScheduledWorkout,
  onOpenSession: (sessionId: string) => void,
  onSelectDay: (day: ClientRoutineDay) => void,
): void {
  const sessionId = finishedSessionId(workout);
  if (sessionId) {
    onOpenSession(sessionId);
    return;
  }
  if (!workout.completed) onSelectDay(scheduledWorkoutToRoutineDay(workout));
}

function CalendarScheduleSections(props: {
  nextWorkout: ScheduledWorkout | null;
  onOpenSession: (sessionId: string) => void;
  onOpenTest: (scheduleId: string) => void;
  onSelectDay: (day: ClientRoutineDay) => void;
  schedule: Extract<ReturnType<typeof resolveRoutineWeekSchedule>, { mode: 'calendar' }>;
  t: (key: string, options?: Record<string, unknown>) => string;
  todayTest: ClientPhysicalTestSchedule | null;
}): React.JSX.Element {
  const s = useClientShellStyles();
  const styles = useThemedStyles(createStyles);
  const { schedule, t } = props;

  return (
    <>
      <View style={styles.todaySection}>
        <Text style={s.routineSectionLabel}>{t('mobile.client.routine.today')}</Text>
        {props.todayTest ? (
          <TodayTestCard onPress={() => props.onOpenTest(props.todayTest!.id)} schedule={props.todayTest} t={t} />
        ) : null}
        {schedule.todayWorkouts.map((workout) => (
          <ScheduledWorkoutCard
            isActive
            isDone={workout.completed}
            key={`${workout.date}-${workout.planDayId}`}
            onPress={() => openScheduledWorkout(workout, props.onOpenSession, props.onSelectDay)}
            subtitle={t('mobile.client.routine.scheduledToday')}
            workout={workout}
          />
        ))}
        {schedule.todayWorkouts.length === 0 && schedule.isRestDay ? (
          <View style={styles.restDayCard}>
            <Text style={styles.restDayTitle}>{t('mobile.client.routine.restDay')}</Text>
            <Text style={styles.restDaySubtitle}>{restDayCardSubtitle(props.nextWorkout, t)}</Text>
          </View>
        ) : null}
      </View>
      {schedule.otherDays.length > 0 ? (
        <>
          <View style={s.routineSeparator} />
          <Text style={s.routineSectionLabel}>{t('mobile.client.routine.otherDays')}</Text>
          <View style={styles.otherDays}>
            {schedule.otherDays.map((workout) => (
              <ScheduledWorkoutCard
                isDone={workout.completed}
                key={`${workout.date}-${workout.planDayId}`}
                onPress={() => openScheduledWorkout(workout, props.onOpenSession, props.onSelectDay)}
                subtitle={formatScheduledDateLabel(workout.date)}
                workout={workout}
              />
            ))}
          </View>
        </>
      ) : null}
    </>
  );
}

function AssignedRoutineSection(props: {
  completedPlanDayIds: Set<string>;
  days: ClientRoutineDay[];
  onOpenTest: (scheduleId: string) => void;
  onSelectDay: (day: ClientRoutineDay) => void;
  t: (key: string) => string;
  todayTest: ClientPhysicalTestSchedule | null;
}): React.JSX.Element {
  const s = useClientShellStyles();
  const styles = useThemedStyles(createStyles);
  return (
    <>
      {props.todayTest ? (
        <TodayTestCard onPress={() => props.onOpenTest(props.todayTest!.id)} schedule={props.todayTest} t={props.t} />
      ) : null}
      <Text style={s.routineSectionLabel}>{props.t('mobile.client.routine.assignedDays')}</Text>
      <View style={styles.otherDays}>
        {props.days.map((day) => (
          <RoutineDayCard
            day={day}
            isDone={props.completedPlanDayIds.has(day.id)}
            key={day.id}
            onPress={() => props.onSelectDay(day)}
          />
        ))}
      </View>
    </>
  );
}

function TodayTestCard(props: {
  onPress: () => void;
  schedule: ClientPhysicalTestSchedule;
  t: (key: string) => string;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const test = props.schedule.physicalTest;
  return (
    <Pressable onPress={props.onPress} style={styles.testCard}>
      <Text style={styles.testMeta}>{`${test.category} · ${test.level}`}</Text>
      <Text style={styles.testName}>{test.name}</Text>
      <Text numberOfLines={2} style={styles.testObjective}>
        {test.objective}
      </Text>
      <Text style={styles.testAction}>
        {props.schedule.result ? props.t('client.physicalTests.viewData') : props.t('client.physicalTests.openTest')}
      </Text>
    </Pressable>
  );
}

function RoutineHeroCard(props: {
  routine: ClientRoutine;
  t: (key: string, options?: Record<string, unknown>) => string;
}): React.JSX.Element {
  const s = useClientShellStyles();
  return (
    <View style={s.routineHero}>
      <Text style={s.routineHeroName}>{humanizeRoutineName(props.routine.name)}</Text>
      <Text style={s.routineHeroSub}>
        {`${props.routine.planDays.length} ${props.t('mobile.client.routine.trainingDays')}`}
      </Text>
      {props.routine.expectedCompletionDays ? (
        <View style={s.routineHeroMeta}>
          <Text style={s.sectionLabel}>{props.t('mobile.client.routine.mesocycle')}</Text>
          <Text style={s.fieldValue}>
            {props.t('mobile.client.routine.durationValue', { count: props.routine.expectedCompletionDays })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function ScheduledWorkoutCard(props: {
  isActive?: boolean;
  isDone?: boolean;
  onPress: () => void;
  subtitle: string;
  workout: ScheduledWorkout;
}): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  const styles = useThemedStyles(createStyles);
  const exerciseCount = props.workout.routineDay?.exercises.length;
  const warmupCount = warmupExerciseCount(props.workout.routineDay?.warmups);
  return (
    <Pressable
      onPress={props.onPress}
      style={[s.dayCard, props.isActive && s.dayCardActive, props.isDone && styles.dayCardDone]}
    >
      <View style={s.dayInfo}>
        <Text style={s.dayName}>{props.workout.title}</Text>
        <Text style={styles.daySubtitle}>{props.subtitle}</Text>
        {exerciseCount != null ? (
          <View style={[s.dayExPill, styles.dayCountPill]}>
            <Text style={s.dayExPillText}>{formatDayExerciseCount(exerciseCount, warmupCount, t)}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.dayRight}>
        {props.isDone ? (
          <View style={styles.donePill}>
            <Text style={styles.donePillText}>{t('mobile.client.session.done')}</Text>
          </View>
        ) : null}
        <Text style={s.dayChevron}>{'›'}</Text>
      </View>
    </Pressable>
  );
}

function RoutineDayCard(props: {
  day: ClientRoutineDay;
  isActive?: boolean;
  isDone?: boolean;
  onPress: () => void;
  subtitle?: string;
}): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  const styles = useThemedStyles(createStyles);
  const warmupCount = warmupExerciseCount(props.day.warmups);
  return (
    <Pressable
      onPress={props.onPress}
      style={[s.dayCard, props.isActive && s.dayCardActive, props.isDone && styles.dayCardDone]}
    >
      <View style={s.dayInfo}>
        <Text style={s.dayName}>{props.day.title}</Text>
        <Text style={styles.daySubtitle}>{props.subtitle ?? `Día ${props.day.dayIndex}`}</Text>
        <View style={[s.dayExPill, styles.dayCountPill]}>
          <Text style={s.dayExPillText}>{formatDayExerciseCount(props.day.exercises.length, warmupCount, t)}</Text>
        </View>
      </View>
      <View style={styles.dayRight}>
        {props.isDone ? (
          <View style={styles.donePill}>
            <Text style={styles.donePillText}>{t('mobile.client.session.done')}</Text>
          </View>
        ) : null}
        <Text style={s.dayChevron}>{'›'}</Text>
      </View>
    </Pressable>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    todaySection: {
      marginBottom: 8,
    },
    restDayCard: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: 16,
      borderWidth: 1,
      marginTop: 8,
      paddingHorizontal: 16,
      paddingVertical: 18,
    },
    restDayTitle: {
      color: t.textStrong,
      fontSize: 16,
      fontWeight: '600',
    },
    restDaySubtitle: {
      color: t.textMuted,
      fontSize: 13,
      marginTop: 4,
    },
    otherDays: {
      gap: 16,
      marginTop: 8,
    },
    testAction: { color: t.textOnNavy, fontSize: 13, fontWeight: '800', marginTop: 8 },
    testCard: {
      backgroundColor: t.bgNavy,
      borderColor: t.bgNavySoft,
      borderRadius: 16,
      borderWidth: 1,
      gap: 4,
      marginBottom: 12,
      padding: 16,
    },
    testMeta: { color: t.textOnNavyMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
    testName: { color: t.textOnNavy, fontSize: 18, fontWeight: '800' },
    testObjective: { color: t.textOnNavyMuted, fontSize: 13, lineHeight: 18 },
    dayCountPill: {
      alignSelf: 'flex-start',
      marginTop: 6,
    },
    dayRight: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: 12,
    },
    daySubtitle: {
      color: t.textMuted,
      fontSize: 13,
      marginTop: 4,
    },
    dayCardDone: {
      borderColor: t.emerald,
    },
    donePill: {
      backgroundColor: t.emeraldSoft,
      borderRadius: t.radiusFull,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    donePillText: {
      color: t.success,
      fontSize: 12,
      fontWeight: '700',
    },
  });
}
