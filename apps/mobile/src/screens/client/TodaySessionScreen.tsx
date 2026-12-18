import React, { useCallback, useMemo, useRef, useState } from 'react';
import { WorkoutGuideCard } from './WorkoutGuideCard';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { ApiClientError } from '../../data/api-client';
import type { EnqueueResult } from '../../data/hooks/useSessionDraft';
import { useSessionQuery, sessionWritePath } from '../../data/hooks/useTodaySession';
import { applyPendingOps } from '../../data/offline/apply-pending';
import type {
  LogIntervalMutationInput,
  LogIsometricSetMutationInput,
  LogMobilitySetMutationInput,
  LogPlioSetMutationInput,
  LogSetMutationInput,
  LogSportMutationInput,
  SessionItem,
  SessionView,
} from '../../data/hooks/useTodaySession';
import { useSessionStyles } from '../../theme/sessionStyles';
import { ConfirmModal } from '../../theme/ConfirmModal';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { showError, showToast } from '../../shell/client/feedback';
import { ActiveExerciseScreen } from './ActiveExerciseScreen';
import { CircuitRunScreen } from './CircuitRunScreen';
import { RoutineDayScreen } from './RoutineDayScreen';
import { startSessionPayloadFromMorningCheckin } from './session-checkin.utils';
import { useOptionalCoachNotice } from './MorningCheckinGate';
import { ShortWorkoutGuard, type ShortWorkoutStep } from './ShortWorkoutGuard';
import { freezeWorkoutDuration, isShortWorkout } from './session-rpe.utils';
import { SessionRpeModal } from './SessionRpeModal';
import { SessionAdjustmentNote } from './SessionAdjustmentNote';
import { SessionSyncBanner } from './SessionSyncBanner';
import { useRecordExerciseOrder } from './exercise-order.queue';
import { finishDayRemainderMessage } from './session-completion.utils';
import { finishDayWithPendingRest } from './day-finish-rest';
import { saveLoggedSet, useOfflineSessionActions, notifyFinishedSession, type FinishInput } from './today-session.sync';
import { WorkoutSummaryScreen } from './WorkoutSummaryScreen';
import { usePersistedSessionTimers, useWorkoutElapsed } from './today-session.timers';
import { useRestEndNotification } from '../../features/timers/rest-notification';
import { useWorkoutKeepAwake } from '../../features/timers/useKeepAwake';
import { localDateKey, readTodayCheckin } from './daily-checkin.utils';
import { useAuthStore } from '../../store/auth.store';
import { useDailyCheckinStore } from '../../store/daily-checkin.store';
import type { RestState } from './session-rest.types';

type WorkoutFinishSummary = { durationSeconds: number | null; pending: boolean; sessionRpe: number };

type TodaySessionScreenProps = {
  onClose: () => void;
  onFinishedDay: () => void;
  sessionId: string;
};

type TodaySessionBodyProps = {
  exerciseSyncBanner: React.ReactNode;
  guideSync: { pendingCount: number; conflictsCount: number };
  completedRestKeys: string[];
  exerciseGroup: SessionItem[];
  finishedExerciseIds: ReadonlySet<string>;
  isCompleted: boolean;
  isPending: boolean;
  isRunning: boolean;
  onLogInterval: (input: LogIntervalMutationInput) => Promise<EnqueueResult | 'missing' | void> | void;
  onLogIsometricSet: (input: LogIsometricSetMutationInput) => Promise<EnqueueResult | 'missing' | void> | void;
  onLogMobilitySet: (input: LogMobilitySetMutationInput) => Promise<EnqueueResult | 'missing' | void> | void;
  onLogPlioSet: (input: LogPlioSetMutationInput) => Promise<EnqueueResult | 'missing' | void> | void;
  onLogSet: (input: LogSetMutationInput) => Promise<EnqueueResult | 'missing' | void> | void;
  onLogSport: (input: LogSportMutationInput) => Promise<EnqueueResult | 'missing' | void> | void;
  onAdjustRest: (endAt: number, lastSeenAt: number) => void;
  onClose: () => void;
  onCloseExercise: () => void;
  onFinishDay: () => void;
  onFinishExercise: (itemId: string, complete?: boolean) => void;
  onRestFinish: () => void;
  onCollapseRest: () => void;
  onExpandRest: () => void;
  onNavigateExercise: (item: SessionItem) => void;
  onSelectExercise: (item: SessionItem, group: SessionItem[]) => void;
  onStartRest: (setKey: string, seconds: number) => void;
  onReopenRest: () => void;
  onShiftRest: (deltaSeconds: number) => void;
  banner: React.ReactNode;
  restState: RestState | null;
  selectedExercise: SessionItem | null;
  session: SessionView;
  sessionId: string;
  showActiveDay: boolean;
  t: (key: string, options?: Record<string, unknown>) => string;
  workoutElapsed: string | undefined;
};

function TodaySessionBody(props: TodaySessionBodyProps): React.JSX.Element {
  const sessionStyles = useSessionStyles();
  const styles = useThemedStyles(createStyles);
  const [runIds, setRunIds] = useState<string[] | null>(null);
  const runGroup = runIds ? props.session.items.filter((item) => runIds.includes(item.id)) : [];
  return (
    <SafeAreaView style={sessionStyles.safeArea}>
      <View style={sessionStyles.container}>
        {props.banner}
        {props.isPending ? (
          <View style={styles.pendingWrap}>
            <Text style={sessionStyles.emptyText}>{props.t('mobile.shell.loading')}</Text>
          </View>
        ) : null}

        {props.showActiveDay ? (
          <>
            <RoutineDayScreen
              mode={'active'}
              dayTitle={props.session.dayTitle ?? props.t('client.today.title')}
              exercises={props.session.items}
              finishedExerciseIds={props.finishedExerciseIds}
              session={props.session}
              warmups={props.session.warmups}
              onClose={props.onClose}
              onRunBlock={props.isRunning ? (group) => setRunIds(group.map((item) => item.id)) : undefined}
              onSelectExercise={props.onSelectExercise}
              onFinishDay={props.onFinishDay}
              onOpenRest={props.onReopenRest}
              onRestFinish={props.onRestFinish}
              rest={props.selectedExercise || runIds ? null : props.restState}
              workoutElapsed={props.workoutElapsed}
            />
          </>
        ) : null}
      </View>

      {runIds && runGroup.length > 1 && props.isRunning ? (
        <CircuitRunScreen
          group={runGroup}
          sessionId={props.sessionId}
          onAdjustRest={props.onAdjustRest}
          onClose={() => setRunIds(null)}
          onCollapseRest={props.onCollapseRest}
          onComplete={() => {
            runGroup.forEach((item) => props.onFinishExercise(item.id));
            setRunIds(null);
          }}
          onExpandRest={props.onExpandRest}
          onLogInterval={props.onLogInterval}
          onLogIsometricSet={props.onLogIsometricSet}
          onLogMobilitySet={props.onLogMobilitySet}
          onLogPlioSet={props.onLogPlioSet}
          onLogSet={props.onLogSet}
          onLogSport={props.onLogSport}
          onRestFinish={props.onRestFinish}
          onShiftRest={props.onShiftRest}
          onStartRest={props.onStartRest}
          restState={props.restState}
          workoutElapsed={props.workoutElapsed}
        />
      ) : null}
      {props.selectedExercise && (props.isRunning || props.isCompleted) ? (
        <ActiveExerciseScreen
          guideSync={props.guideSync}
          guideContext={`${props.session.dayTitle ?? ''} · ${props.session.sessionDate}`}
          guideEditable={props.isRunning && props.session.sessionDate === localDateKey()}
          syncBanner={props.exerciseSyncBanner}
          exerciseGroup={props.exerciseGroup.length > 0 ? props.exerciseGroup : [props.selectedExercise]}
          item={props.selectedExercise}
          readOnly={props.isCompleted}
          restState={props.restState}
          sessionId={props.sessionId}
          visible
          workoutElapsed={props.workoutElapsed}
          completedRestKeys={props.completedRestKeys}
          onAdjustRest={props.onAdjustRest}
          onClose={props.onCloseExercise}
          onNavigateExercise={props.onNavigateExercise}
          onCollapseRest={props.onCollapseRest}
          onExpandRest={props.onExpandRest}
          onRestFinish={props.onRestFinish}
          onFinishExercise={props.onFinishExercise}
          onStartRest={props.onStartRest}
          onShiftRest={props.onShiftRest}
          onLogSet={props.onLogSet}
          onLogPlioSet={props.onLogPlioSet}
          onLogMobilitySet={props.onLogMobilitySet}
          onLogIsometricSet={props.onLogIsometricSet}
          onLogSport={props.onLogSport}
          onLogInterval={props.onLogInterval}
        />
      ) : null}
    </SafeAreaView>
  );
}

/* eslint-disable max-lines-per-function -- session screen wires mutations, rest timer, and selected exercise sync. */
export function TodaySessionScreen({ onClose, onFinishedDay, sessionId }: TodaySessionScreenProps): React.JSX.Element {
  const { t } = useTranslation();
  const sessionStyles = useSessionStyles();
  const styles = useThemedStyles(createStyles);
  const sessionQuery = useSessionQuery(sessionId);
  const actions = useOfflineSessionActions(sessionId, sessionQuery.data ?? null, sessionQuery.dataUpdatedAt);
  const rawSession = sessionQuery.data ?? actions.draft?.session ?? null;
  const pendingOps = actions.draft?.ops;
  const session = useMemo(
    () => (rawSession ? applyPendingOps(rawSession, pendingOps ?? []) : null),
    [pendingOps, rawSession],
  );

  const timers = usePersistedSessionTimers(sessionId, session, sessionQuery.data?.status);
  useRestEndNotification(timers.hydrated ? timers.restState : undefined, {
    body: t('mobile.client.rest.doneBody'),
    channelName: t('mobile.client.tools.restChannelName'),
    title: t('mobile.client.rest.doneTitle'),
  });
  const workoutElapsed = useWorkoutElapsed(session);
  useWorkoutKeepAwake(session?.status === 'IN_PROGRESS');
  const [finishedExerciseIds, setFinishedExerciseIds] = useState<Set<string>>(() => new Set());
  const [finishConfirmOpen, setFinishConfirmOpen] = useState(false);
  const recordExerciseOrder = useRecordExerciseOrder(
    session,
    sessionQuery.data ?? session,
    finishedExerciseIds,
    actions.enqueue,
  );
  const [guardStep, setGuardStep] = useState<ShortWorkoutStep | null>(null);
  const [rpeVisible, setRpeVisible] = useState(false);
  const finishDurationSeconds = useRef<number | null>(null);
  const finishInstant = useRef<string | null>(null);
  const discardGuard = useRef(false);
  const [finishBusy, setFinishBusy] = useState(false);
  const startPromptedRef = React.useRef(false);
  const pendingFinishRpe = React.useRef<number | null>(null);
  const [summary, setSummary] = useState<WorkoutFinishSummary | null>(null);
  const [checkinHydrated, setCheckinHydrated] = useState(useDailyCheckinStore.persist.hasHydrated());
  const notifyCoach = useOptionalCoachNotice();
  const userId = useAuthStore((state) => state.userId);
  const entries = useDailyCheckinStore((state) => state.entries);
  const todayScores = readTodayCheckin(entries, userId, localDateKey())?.scores ?? null;

  React.useEffect(() => {
    return useDailyCheckinStore.persist.onFinishHydration(() => {
      setCheckinHydrated(true);
    });
  }, []);

  const isPending = session?.status === 'PENDING';
  const isRunning = session?.status === 'IN_PROGRESS';
  const isCompleted = session?.status === 'COMPLETED';
  const showActiveDay = isRunning || isCompleted;

  const handleMutationError = useCallback(
    (error: unknown) => {
      if (!(error instanceof ApiClientError)) {
        showError(t('mobile.client.session.saveSetError'));
        return;
      }
      if (!error.requestId) {
        showError(error.message);
        return;
      }
      const reference = t('mobile.client.session.errorRef', { id: error.requestId });
      showError(`${error.message}\n${reference}`);
    },
    [t],
  );

  React.useEffect(() => {
    const source = sessionQuery.data;
    if (!checkinHydrated || source?.status !== 'PENDING' || startPromptedRef.current) {
      return;
    }
    startPromptedRef.current = true;
    const startPayload = startSessionPayloadFromMorningCheckin(todayScores);
    void actions
      .enqueue(source, {
        body: startPayload,
        dedupeKey: 'start',
        kind: 'start',
        path: sessionWritePath(sessionId, 'start'),
      })
      .then((outcome) => {
        if (outcome === 'pending') showToast(t('mobile.client.sync.savedOffline'));
      })
      .catch((error) => {
        startPromptedRef.current = false;
        handleMutationError(error);
      });
  }, [actions, checkinHydrated, handleMutationError, sessionId, sessionQuery.data, t, todayScores]);

  const handleFinishDay = useCallback(() => {
    if (finishBusy || isCompleted) {
      return;
    }
    setFinishConfirmOpen(true);
  }, [finishBusy, isCompleted]);

  const proceedFinishDay = useCallback(() => {
    if (finishBusy || isCompleted) {
      return;
    }
    setFinishConfirmOpen(false);
    const seconds = session ? freezeWorkoutDuration(session) : null;
    finishDurationSeconds.current = seconds;
    finishInstant.current = new Date().toISOString();
    if (isShortWorkout(seconds)) {
      setGuardStep('register');
      return;
    }
    setRpeVisible(true);
  }, [finishBusy, isCompleted, session]);

  const handleRegisterShortWorkout = useCallback(() => {
    setGuardStep(null);
    setRpeVisible(true);
  }, []);

  const handleConfirmDiscard = useCallback(() => {
    if (finishBusy || discardGuard.current) return;
    discardGuard.current = true;
    setFinishBusy(true);
    void actions
      .discard()
      .then(() => {
        timers.clearSessionTimers();
        setGuardStep(null);
        onClose();
      })
      .catch(() => {
        showError(t('mobile.client.session.shortDiscardOffline'));
      })
      .finally(() => {
        discardGuard.current = false;
        setFinishBusy(false);
      });
  }, [actions, finishBusy, onClose, t, timers]);

  const handleSaveSessionRpe = useCallback(
    (input: FinishInput) => {
      const { sessionRpe } = input;
      if (finishBusy) return;
      setFinishBusy(true);
      void finishDayWithPendingRest({
        clearTimers: () => timers.clearSessionTimers(),
        finish: () => actions.enqueueFinish(input, finishDurationSeconds.current, finishInstant.current),
        items: session?.items ?? [],
        now: Date.now(),
        rest: timers.restState,
        save: (payload) => saveLoggedSet(actions, payload),
      })
        .then(async (closed) => {
          if (closed.status === 'rest-failed') return;
          if (closed.status !== 'finished') {
            setRpeVisible(false);
            return;
          }
          const { outcome } = closed;
          setRpeVisible(false);
          if (sessionRpe == null) {
            if (outcome === 'pending') showToast(t('mobile.client.sync.savedOffline'));
            onFinishedDay();
            return;
          }
          setSummary({ durationSeconds: finishDurationSeconds.current, pending: outcome === 'pending', sessionRpe });
          if (outcome === 'pending') {
            pendingFinishRpe.current = sessionRpe;
            showToast(t('mobile.client.sync.savedOffline'));
            return;
          }
          await notifyFinishedSession(notifyCoach, sessionRpe, t);
        })
        .catch((error) => {
          handleMutationError(error);
        })
        .finally(() => setFinishBusy(false));
    },
    [actions, finishBusy, handleMutationError, notifyCoach, onFinishedDay, session?.items, t, timers],
  );

  React.useEffect(() => {
    if (pendingFinishRpe.current == null) return;
    if (session?.status !== 'COMPLETED' || actions.pendingCount > 0 || actions.conflicts.length > 0) return;
    const sessionRpe = pendingFinishRpe.current;
    pendingFinishRpe.current = null;
    setSummary((current) => (current ? { ...current, pending: false } : current));
    void notifyFinishedSession(notifyCoach, sessionRpe, t);
  }, [actions.conflicts.length, actions.pendingCount, notifyCoach, session?.status, t]);

  const handleFinishExercise = useCallback(
    (itemId: string, complete = true) => {
      if (complete) {
        setFinishedExerciseIds((current) => new Set(current).add(itemId));
        recordExerciseOrder(itemId);
      }
      timers.leaveExercise();
    },
    [recordExerciseOrder, timers.leaveExercise],
  );

  if (!session) {
    return (
      <View style={styles.centerContainer}>
        <Text style={sessionStyles.emptyText}>{t('client.today.empty')}</Text>
      </View>
    );
  }

  const syncBanner = (
    <SessionSyncBanner
      conflicts={actions.conflicts}
      onDismiss={() => {
        void actions.dismissConflicts();
      }}
      onRetry={() => {
        void actions.flush();
      }}
      pendingCount={actions.pendingCount}
    />
  );
  const guideSync = { pendingCount: actions.pendingCount, conflictsCount: actions.conflicts.length };

  return (
    <>
      <TodaySessionBody
        exerciseSyncBanner={syncBanner}
        guideSync={guideSync}
        banner={
          <>
            <SessionAdjustmentNote />
            <WorkoutGuideCard
              {...guideSync}
              location={'day'}
              editable={Boolean(isRunning && session.sessionDate === localDateKey())}
              context={`${session.dayTitle ?? ''} · ${session.sessionDate}`}
            />
            {syncBanner}
          </>
        }
        completedRestKeys={timers.completedRestKeys}
        exerciseGroup={timers.exerciseGroup}
        finishedExerciseIds={finishedExerciseIds}
        isCompleted={isCompleted}
        isPending={isPending}
        isRunning={isRunning}
        onAdjustRest={timers.onAdjustRest}
        onLogInterval={actions.handleLogInterval}
        onLogIsometricSet={actions.handleLogIsometricSet}
        onLogMobilitySet={actions.handleLogMobilitySet}
        onLogPlioSet={actions.handleLogPlioSet}
        onLogSet={actions.handleLogSet}
        onLogSport={actions.handleLogSport}
        onClose={onClose}
        onCloseExercise={timers.leaveExercise}
        onFinishDay={handleFinishDay}
        onFinishExercise={handleFinishExercise}
        onCollapseRest={timers.onCollapseRest}
        onExpandRest={timers.onExpandRest}
        onNavigateExercise={timers.onNavigateExercise}
        onRestFinish={timers.onRestFinish}
        onSelectExercise={timers.onSelectExercise}
        onStartRest={timers.onStartRest}
        onReopenRest={timers.onReopenRest}
        onShiftRest={timers.onShiftRest}
        restState={timers.restState}
        selectedExercise={timers.selectedExercise}
        session={session}
        sessionId={sessionId}
        showActiveDay={showActiveDay}
        t={t}
        workoutElapsed={workoutElapsed}
      />
      <ConfirmModal
        cancelLabel={t('mobile.client.session.finishDayCancel')}
        confirmLabel={t('mobile.client.session.finishDay')}
        confirmTone={'danger'}
        message={finishDayRemainderMessage(t, session?.items ?? [])}
        title={t('mobile.client.session.finishDayConfirmTitle')}
        visible={finishConfirmOpen}
        onCancel={() => setFinishConfirmOpen(false)}
        onConfirm={proceedFinishDay}
      />
      <ShortWorkoutGuard
        busy={finishBusy}
        step={guardStep}
        onBack={() => setGuardStep('register')}
        onConfirmMistake={handleConfirmDiscard}
        onDecline={() => setGuardStep('mistake')}
        onRegister={handleRegisterShortWorkout}
      />
      <SessionRpeModal
        isSubmitting={finishBusy}
        onClose={() => setRpeVisible(false)}
        onSubmit={handleSaveSessionRpe}
        visible={rpeVisible}
      />
      <WorkoutSummaryScreen
        durationSeconds={summary?.durationSeconds ?? null}
        onClose={() => {
          setSummary(null);
          onFinishedDay();
        }}
        recordsPending={summary?.pending === true}
        session={session}
        sessionRpe={summary?.sessionRpe ?? null}
        visible={summary != null}
      />
    </>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    centerContainer: {
      alignItems: 'center',
      backgroundColor: t.bgSoft,
      flex: 1,
      justifyContent: 'center',
    },
    pendingWrap: {
      flex: 1,
      justifyContent: 'center',
      padding: 16,
    },
  });
}
