import React, { useRef, useState } from 'react';
import { ExerciseDistanceHeader } from './ExerciseDistanceHeader';
import { useFieldScroll } from './scroll-field-into-view';
import { WorkoutGuideCard, type GuideSyncState } from './WorkoutGuideCard';
import { useWorkoutGuide } from './WorkoutGuideContext';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { EnqueueResult } from '../../data/hooks/useSessionDraft';
import {
  useExerciseHistoryQuery,
  type LogIntervalMutationInput,
  type LogIsometricSetMutationInput,
  type LogMobilitySetMutationInput,
  type LogPlioSetMutationInput,
  type LogSetMutationInput,
  type LogSportMutationInput,
  type SessionItem,
} from '../../data/hooks/useTodaySession';
import { YouTubeVideoModal } from '../../components/YouTubeVideoModal';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useSessionStyles } from '../../theme/sessionStyles';
import { showToast } from '../../shell/client/feedback';
import {
  elapsedRestSeconds,
  formatSessionRepRange,
  getSourceExerciseId,
  getStrengthSessionItemId,
  readSessionYoutubeUrl,
  setWasLogged,
  type LogPayload,
} from './active-exercise.helpers';
import { useActiveSetDraft } from './active-exercise.draft';
import { useActiveSetSave } from './active-exercise.session';
import { useRestCountdown } from '../../features/timers/useRestCountdown';
import { restItemId } from '../../features/timers/rest-shift';
import { ExerciseCommentModal } from './ExerciseCommentModal';
import { ExerciseNotesPanel } from './ExerciseNotesPanel';
import { PreviousDaysOverlay } from './PreviousDaysOverlay';
import { ExerciseSetCard } from './ActiveExerciseSetCard';
import { RestTimerOverlay } from './RestTimerOverlay';
import { RestAutoStartToggle } from './RestAutoStartToggle';
import { RomScaleModal } from './RomScaleModal';
import type { RestState } from './session-rest.types';
import { ExerciseActionBar, ExerciseSessionFooter } from './ActiveExerciseSetPanel';
import { useClientPreferencesStore } from '../../store/client-preferences.store';
import { ActiveExerciseSetDeck } from './cards/ActiveExerciseSetDeck';

type LogResult = Promise<EnqueueResult | 'missing' | void> | void;

export type ActiveExerciseScreenProps = {
  guideSync: GuideSyncState;
  guideContext: string;
  guideEditable: boolean;
  syncBanner?: React.ReactNode;
  exerciseGroup: SessionItem[];
  item: SessionItem;
  readOnly?: boolean;
  sessionId: string;
  visible: boolean;
  workoutElapsed?: string;
  completedRestKeys: string[];
  onAdjustRest: (endAt: number, lastSeenAt: number) => void;
  onClose: () => void;
  onCollapseRest: () => void;
  onExpandRest: () => void;
  onFinishExercise: (itemId: string, complete?: boolean) => void;
  onNavigateExercise: (item: SessionItem) => void;
  onRestFinish: () => void;
  onLogInterval: (input: LogIntervalMutationInput) => LogResult;
  onLogIsometricSet: (input: LogIsometricSetMutationInput) => LogResult;
  onLogMobilitySet: (input: LogMobilitySetMutationInput) => LogResult;
  onLogPlioSet: (input: LogPlioSetMutationInput) => LogResult;
  onLogSet: (input: LogSetMutationInput) => LogResult;
  onLogSport: (input: LogSportMutationInput) => LogResult;
  onStartRest: (setKey: string, seconds: number) => void;
  onShiftRest: (deltaSeconds: number) => void;
  restState: RestState | null;
};

export function ActiveExerciseScreen(props: ActiveExerciseScreenProps): React.JSX.Element {
  const guide = useWorkoutGuide();
  const draft = useActiveSetDraft(props.item);
  const save = useActiveSetSave(props.item, draft.drafts, draft.setCount, async (body) => {
    const result = await sendLoggedSet(props, body);
    if (props.guideEditable && guide.guide.status === 'in_progress' && !guide.paused) {
      void guide.recordSaved(result, body);
    }
    return result;
  });
  return <ActiveExerciseFrame draft={draft} save={save} screen={props} />;
}

function ActiveExerciseFrame(props: {
  draft: ReturnType<typeof useActiveSetDraft>;
  save: ReturnType<typeof useActiveSetSave>;
  screen: ActiveExerciseScreenProps;
}): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const cardView = useClientPreferencesStore((state) => state.cardView);
  const screen = props.screen;
  const fieldScroll = useFieldScroll();
  const finishedRestKey = useRef<string | null>(null);
  const [showComment, setShowComment] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [showPrevious, setShowPrevious] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const remaining = useRestCountdown(screen.restState, screen.onAdjustRest, () => {
    completeRest(screen, props.save, finishedRestKey);
  });
  const youtubeUrl = readSessionYoutubeUrl(screen.item);
  const history = useExerciseHistoryQuery(getSourceExerciseId(screen.item), screen.sessionId, screen.visible);

  return (
    <Modal animationType={'slide'} onRequestClose={screen.onClose} visible={screen.visible}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <ExerciseChrome
          onOpenComment={() => setShowComment(true)}
          onOpenNotes={() => setShowNotes(true)}
          onOpenVideo={() => openVideo(youtubeUrl, setShowVideo, t)}
          screen={screen}
          t={t}
        />
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps={'handled'}
          onLayout={fieldScroll.onLayout}
          onScroll={fieldScroll.onScroll}
          ref={fieldScroll.scrollRef}
          scrollEventThrottle={16}
        >
          {screen.syncBanner}
          <ExerciseDistanceHeader key={screen.item.id} item={screen.item} />
          <WorkoutGuideCard
            {...screen.guideSync}
            context={`${screen.guideContext} · ${screen.item.displayName}`}
            editable={screen.guideEditable}
            location={'exercise'}
            onOpenComment={() => setShowComment(true)}
          />
          <ExerciseSetSection
            cardView={cardView}
            draft={props.draft}
            history={history.data ?? []}
            onFocus={fieldScroll.onFocus}
            remaining={remaining}
            save={props.save}
            screen={screen}
            t={t}
          />
        </ScrollView>
        <ExerciseSessionFooter
          busy={props.save.busy}
          finishing={props.save.finishing}
          onFinish={() => void props.save.finishExercise((complete) => screen.onFinishExercise(screen.item.id, complete))}
          onOpenHistory={screen.item.type === 'strength' ? () => setShowPrevious(true) : undefined}
          readOnly={screen.readOnly}
          t={t}
          workoutElapsed={screen.workoutElapsed}
        />
        <ExerciseOverlays
          draft={props.draft}
          onCloseComment={() => setShowComment(false)}
          onCloseNotes={() => setShowNotes(false)}
          onClosePrevious={() => setShowPrevious(false)}
          onCloseVideo={() => setShowVideo(false)}
          screen={screen}
          showComment={showComment}
          showNotes={showNotes}
          showPrevious={showPrevious}
          showVideo={showVideo}
          youtubeUrl={youtubeUrl}
        />
        {screen.restState?.expanded ? (
          <RestTimerOverlay
            onFinish={() => completeRest(screen, props.save, finishedRestKey)}
            onHide={screen.onCollapseRest}
            onShift={screen.onShiftRest}
            remaining={remaining ?? 0}
            totalSeconds={screen.restState.seconds}
            visible
          />
        ) : null}
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ExerciseSetSection(props: {
  cardView: boolean;
  draft: ReturnType<typeof useActiveSetDraft>;
  history: ReturnType<typeof useExerciseHistoryQuery>['data'];
  onFocus: (node: number) => void;
  remaining: number | null;
  save: ReturnType<typeof useActiveSetSave>;
  screen: ActiveExerciseScreenProps;
  t: TFunction;
}): React.JSX.Element {
  const history = props.history ?? [];
  if (props.cardView) {
    return (
      <ActiveExerciseSetDeck
        draft={props.draft}
        history={history}
        onFocus={props.onFocus}
        remaining={props.remaining}
        save={props.save}
        screen={props.screen}
        t={props.t}
      />
    );
  }
  return (
    <>
      {Array.from({ length: props.draft.setCount }, (_, index) => (
        <ExerciseSetCard
          draft={props.draft}
          history={history}
          key={`${props.screen.item.id}:${index + 1}`}
          onFocus={props.onFocus}
          remaining={props.remaining}
          save={props.save}
          screen={props.screen}
          setIndex={index + 1}
          t={props.t}
        />
      ))}
    </>
  );
}

function ExerciseChrome(props: {
  onOpenComment: () => void;
  onOpenNotes: () => void;
  onOpenVideo: () => void;
  screen: ActiveExerciseScreenProps;
  t: TFunction;
}): React.JSX.Element {
  return (
    <>
      <ExerciseHeader
        group={props.screen.exerciseGroup}
        item={props.screen.item}
        onClose={props.screen.onClose}
        onNavigate={props.screen.onNavigateExercise}
        t={props.t}
      />
      <ExerciseActionBar
        onOpenComment={props.onOpenComment}
        onOpenNotes={props.onOpenNotes}
        onOpenVideo={props.onOpenVideo}
        t={props.t}
      />
      {props.screen.readOnly ? null : <RestAutoStartToggle />}
    </>
  );
}

function ExerciseHeader(props: {
  group: SessionItem[];
  item: SessionItem;
  onClose: () => void;
  onNavigate: (item: SessionItem) => void;
  t: (key: string) => string;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const sessionStyles = useSessionStyles();
  const index = props.group.findIndex((entry) => entry.id === props.item.id);
  const repsRange = formatSessionRepRange(props.item);
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityLabel={props.t('mobile.client.back')}
        accessibilityRole={'button'}
        onPress={props.onClose}
        style={styles.backBtn}
      >
        <Text style={sessionStyles.backArrow}>{'←'}</Text>
      </Pressable>
      <View style={styles.titleWrap}>
        {props.group.length > 1 ? (
          <Pressable
            accessibilityLabel={props.t('mobile.client.session.previousExercise')}
            accessibilityRole={'button'}
            accessibilityState={{ disabled: index <= 0 }}
            disabled={index <= 0}
            onPress={() => props.onNavigate(props.group[index - 1]!)}
            style={styles.navBtn}
          >
            <Text style={[styles.navArrow, index <= 0 && styles.navDisabled]}>{'‹'}</Text>
          </Pressable>
        ) : null}
        <View style={styles.titleBlock}>
          <Text numberOfLines={2} style={styles.title}>
            {props.item.displayName}
          </Text>
          {repsRange ? (
            <Text style={styles.repRange}>{`${props.t('mobile.client.session.repRange')} ${repsRange}`}</Text>
          ) : null}
        </View>
        {props.group.length > 1 ? (
          <Pressable
            accessibilityLabel={props.t('mobile.client.session.nextExercise')}
            accessibilityRole={'button'}
            accessibilityState={{ disabled: index >= props.group.length - 1 }}
            disabled={index >= props.group.length - 1}
            onPress={() => props.onNavigate(props.group[index + 1]!)}
            style={styles.navBtn}
          >
            <Text style={[styles.navArrow, index >= props.group.length - 1 && styles.navDisabled]}>{'›'}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function ExerciseOverlays(props: {
  draft: ReturnType<typeof useActiveSetDraft>;
  onCloseComment: () => void;
  onCloseNotes: () => void;
  onClosePrevious: () => void;
  onCloseVideo: () => void;
  screen: ActiveExerciseScreenProps;
  showComment: boolean;
  showNotes: boolean;
  showPrevious: boolean;
  showVideo: boolean;
  youtubeUrl: null | string;
}): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const romIndex = props.draft.romSet ?? 1;
  return (
    <>
      <RomScaleModal
        onClose={() => props.draft.setRomSet(null)}
        onSave={props.draft.saveRom}
        value={props.draft.drafts[romIndex]?.rom ?? ''}
        visible={props.draft.romSet != null}
      />
      <YouTubeVideoModal
        onClose={props.onCloseVideo}
        title={props.screen.item.displayName}
        visible={props.showVideo}
        youtubeUrl={props.youtubeUrl}
      />
      <ExerciseCommentModal
        exerciseName={props.screen.item.displayName}
        onClose={props.onCloseComment}
        routineDayLabel={t('client.today.title')}
        sessionId={props.screen.sessionId}
        sessionItemId={getStrengthSessionItemId(props.screen.item)}
        visible={props.showComment}
      />
      {props.showNotes ? (
        <Modal animationType={'fade'} onRequestClose={props.onCloseNotes} transparent visible>
          <Pressable onPress={props.onCloseNotes} style={styles.notesOverlay}>
            <View style={styles.notesCard}>
              <ExerciseNotesPanel
                coachInstructions={props.screen.item.coachInstructions}
                trainerNote={props.screen.item.notes}
              />
            </View>
          </Pressable>
        </Modal>
      ) : null}
      <PreviousDaysOverlay
        exerciseType={props.screen.item.type}
        exerciseName={props.screen.item.displayName}
        onClose={props.onClosePrevious}
        sessionId={props.screen.sessionId}
        sourceExerciseId={getSourceExerciseId(props.screen.item)}
        visible={props.showPrevious}
      />
    </>
  );
}

function completeRest(
  screen: ActiveExerciseScreenProps,
  save: ReturnType<typeof useActiveSetSave>,
  finishedRestKey: React.MutableRefObject<string | null>,
): void {
  const rest = screen.restState;
  if (!rest) return;
  const restKey = `${rest.setKey}:${rest.endAt}`;
  if (finishedRestKey.current === restKey) return;
  finishedRestKey.current = restKey;
  if (restItemId(rest.setKey) === screen.item.id) {
    const setIndex = Number(rest.setKey.split(':').at(-1));
    if (Number.isInteger(setIndex) && setIndex > 0) {
      save.rememberRest(setIndex, elapsedRestSeconds(rest.endAt, rest.seconds));
      if (setWasLogged(screen.item, setIndex)) void save.run([setIndex]);
    }
  }
  screen.onRestFinish();
}

export type LogHandlers = Pick<
  ActiveExerciseScreenProps,
  'onLogInterval' | 'onLogIsometricSet' | 'onLogMobilitySet' | 'onLogPlioSet' | 'onLogSet' | 'onLogSport'
>;

export function sendLoggedSet(props: LogHandlers, body: LogPayload): LogResult {
  if ('sessionItemId' in body) return props.onLogSet(body);
  if ('sessionPlioBlockId' in body) return props.onLogPlioSet(body);
  if ('sessionMobilityBlockId' in body) return props.onLogMobilitySet(body);
  if ('sessionIsometricBlockId' in body) return props.onLogIsometricSet(body);
  if ('sessionCardioBlockId' in body) return props.onLogInterval(body);
  if ('sessionSportBlockId' in body) return props.onLogSport(body);
  return Promise.resolve('missing');
}

function openVideo(url: null | string, open: (value: boolean) => void, t: (key: string) => string): void {
  if (!url) {
    showToast(t('mobile.client.exercise.videoEmpty'));
    return;
  }
  open(true);
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    container: { backgroundColor: t.bgSoft, flex: 1 },
    header: { alignItems: 'center', flexDirection: 'row', gap: 8, padding: 16 },
    backBtn: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusFull,
      borderWidth: 1,
      height: 48,
      justifyContent: 'center',
      width: 48,
    },
    titleWrap: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: 4 },
    titleBlock: { flex: 1 },
    title: { color: t.textStrong, fontSize: 18, fontWeight: '800', textAlign: 'center' },
    repRange: { color: t.textMuted, fontSize: 13, textAlign: 'center' },
    navBtn: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
    navArrow: { color: t.accentText, fontSize: 28, fontWeight: '700' },
    navDisabled: { opacity: 0.3 },
    scroll: { gap: 16, padding: 16, paddingBottom: 24 },
    notesOverlay: { alignItems: 'center', backgroundColor: t.overlay, flex: 1, justifyContent: 'center', padding: 24 },
    notesCard: { backgroundColor: t.bgCard, borderRadius: t.radiusXl, maxHeight: '70%', padding: 16, width: '100%' },
  });
}
