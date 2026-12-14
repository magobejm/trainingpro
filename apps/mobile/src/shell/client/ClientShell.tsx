import React, { useCallback, useEffect, useRef, useState } from 'react';
import { WorkoutGuideProvider } from '../../screens/client/WorkoutGuideContext';
import { WorkoutHelpScreen } from '../../screens/client/WorkoutHelpScreen';
import { ClientGlossaryScreen } from '../../screens/client/ClientGlossaryScreen';
import { ClientToolsScreen } from '../../screens/client/tools/ClientToolsScreen';
import { useGlobalRestWatcher } from '../../features/timers/useGlobalRestWatcher';
import { Animated, Dimensions, Easing, Platform, SafeAreaView, StatusBar, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { ClientRoutineDay } from '../../data/hooks/useClientRoutineQuery';
import { ClientCalendarScreen } from '../../screens/client/ClientCalendarScreen';
import { ClientLibraryScreen } from '../../screens/client/ClientLibraryScreen';
import { ClientNotesScreen } from '../../screens/client/ClientNotesScreen';
import { ClientMeasuresScreen } from '../../screens/client/ClientMeasuresScreen';
import { ClientMoodScreen } from '../../screens/client/ClientMoodScreen';
import type { JournalTab } from '../../screens/client/ClientMoodJournalTabs';
import { ClientPlanningScreen } from '../../screens/client/ClientPlanningScreen';
import { ChatScreen } from '../../screens/shared/ChatScreen';
import { IncidentsScreen } from '../../screens/client/IncidentsScreen';
import { NutritionPlanScreen } from '../../screens/client/NutritionPlanScreen';
import { ShoppingListScreen } from '../../screens/client/ShoppingListScreen';
import { PhysicalTestsScreen } from '../../screens/client/PhysicalTestsScreen';
import { ProgressScreen } from '../../screens/client/ProgressScreen';
import { ClientProgressScreen } from '../../screens/client/progress/ClientProgressScreen';
import { TodaySessionScreen } from '../../screens/client/TodaySessionScreen';
import { RoutineScreen } from '../../screens/client/RoutineScreen';
import { ScheduledTestScreen } from '../../screens/client/ScheduledTestScreen';
import { RoutineDayPreviewPanel } from './RoutineDayPreviewPanel';
import type { PlanDayView } from '../../screens/client/client-calendar.helpers';
import { BottomNav, type TabId } from '../../theme/primitives';
import { SLIDE_MS, type MoreMenuId, type OverlayId, type ProgressMode } from './client-shell.constants';
import { useClientShellStyles } from './client-shell.styles';
import { HomeHub } from './ClientShellHome';
import { ProfilePanel } from './ClientShellPanels';
import { MoreScreen } from './MoreScreen';
import { ClientIntakeGate } from '../../screens/client/ClientIntakeGate';
import { MorningCheckinGate } from '../../screens/client/MorningCheckinGate';
import { usePendingDraftFlush } from '../../data/hooks/usePendingDraftFlush';
import { usePresenceHeartbeat } from '../../data/hooks/useChatPresence';
import { useHardwareBack } from './use-hardware-back';
import { useNotificationTargetStore } from '../../store/notification-target.store';
type ListOverlay = Extract<OverlayId, 'calendar' | 'planning' | 'routine'>;

type ShellState = {
  activeTab: TabId;
  activeSessionId: string | null;
  chatDraft?: string;
  overlay: OverlayId;
  progressMode: ProgressMode;
  selectedDay: ClientRoutineDay | null;
  selectedDayView: PlanDayView | null;
  selectedScheduleId: string | null;
  slideX: Animated.Value;
  closeOverlay: () => void;
  finishSessionToList: () => void;
  openChatWithDraft: (message: string) => void;
  openDay: (day: ClientRoutineDay, view?: PlanDayView | null) => void;
  openOverlay: (id: OverlayId) => void;
  openScheduledTest: (scheduleId: string) => void;
  openProgress: (mode: ProgressMode) => void;
  openSession: (sessionId: string) => void;
  setActiveTab: (tab: TabId) => void;
};

function isListOverlay(id: OverlayId): id is ListOverlay {
  return id === 'calendar' || id === 'planning' || id === 'routine';
}

function listOriginFor(id: OverlayId): ListOverlay | null {
  return isListOverlay(id) ? id : null;
}

function slideDistance(): number {
  return Math.max(Dimensions.get('window').width, 1);
}

function slideTo(value: Animated.Value, toValue: number, onEnd?: (finished: boolean) => void): void {
  Animated.timing(value, {
    duration: SLIDE_MS,
    easing: Easing.out(Easing.cubic),
    toValue,
    useNativeDriver: false,
  }).start(({ finished }) => onEnd?.(finished));
}

/* eslint-disable max-lines-per-function -- overlay stack plus session/day back navigation. */
function useShellState(): ShellState {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [overlay, setOverlay] = useState<OverlayId>(null);
  const [selectedDay, setSelectedDay] = useState<ClientRoutineDay | null>(null);
  const [selectedDayView, setSelectedDayView] = useState<PlanDayView | null>(null);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [progressMode, setProgressMode] = useState<ProgressMode>('progress');
  const [chatDraft, setChatDraft] = useState<string | undefined>();
  const slideX = useRef(new Animated.Value(slideDistance())).current;
  const listOriginRef = useRef<ListOverlay | null>(null);
  const overlayRef = useRef<OverlayId>(null);
  const selectedDayRef = useRef<ClientRoutineDay | null>(null);
  overlayRef.current = overlay;
  selectedDayRef.current = selectedDay;

  const animateHome = useCallback(() => {
    slideTo(slideX, slideDistance(), (finished) => {
      if (!finished) {
        return;
      }
      setOverlay(null);
      setProgressMode('progress');
      setSelectedDay(null);
      setSelectedDayView(null);
      setSelectedScheduleId(null);
      setActiveSessionId(null);
      listOriginRef.current = null;
    });
  }, [slideX]);

  const slideIn = useCallback(() => {
    if (overlayRef.current === null) {
      slideX.setValue(slideDistance());
    }
    slideTo(slideX, 0);
  }, [slideX]);

  const openOverlay = useCallback(
    (id: OverlayId) => {
      slideIn();
      listOriginRef.current = listOriginFor(id);
      setOverlay(id);
    },
    [slideIn],
  );

  const closeOverlay = useCallback(() => {
    const current = overlayRef.current;
    if (current === 'session') {
      setActiveSessionId(null);
      if (selectedDayRef.current) {
        setOverlay('routineDay');
        return;
      }
      if (listOriginRef.current) {
        setOverlay(listOriginRef.current);
        return;
      }
      animateHome();
      return;
    }
    if (current === 'routineDay') {
      setSelectedDay(null);
      setSelectedDayView(null);
      if (listOriginRef.current) {
        setOverlay(listOriginRef.current);
        return;
      }
      animateHome();
      return;
    }
    if (current === 'scheduledTest') {
      setSelectedScheduleId(null);
      if (listOriginRef.current) {
        setOverlay(listOriginRef.current);
        return;
      }
      animateHome();
      return;
    }
    animateHome();
  }, [animateHome]);

  const finishSessionToList = useCallback(() => {
    setActiveSessionId(null);
    setSelectedDay(null);
    setSelectedDayView(null);
    if (listOriginRef.current) {
      setOverlay(listOriginRef.current);
      return;
    }
    animateHome();
  }, [animateHome]);

  const openProgress = useCallback(
    (mode: ProgressMode) => {
      listOriginRef.current = null;
      setProgressMode(mode);
      setOverlay('progress');
      slideIn();
    },
    [slideIn],
  );

  const openDay = useCallback(
    (day: ClientRoutineDay, view?: PlanDayView | null) => {
      if (isListOverlay(overlayRef.current)) {
        listOriginRef.current = overlayRef.current;
      }
      setSelectedDay(day);
      setSelectedDayView(view ?? null);
      setOverlay('routineDay');
      slideIn();
    },
    [slideIn],
  );

  const openScheduledTest = useCallback(
    (scheduleId: string) => {
      if (isListOverlay(overlayRef.current)) {
        listOriginRef.current = overlayRef.current;
      }
      setSelectedScheduleId(scheduleId);
      setOverlay('scheduledTest');
      slideIn();
    },
    [slideIn],
  );

  const openSession = useCallback(
    (sessionId: string) => {
      if (isListOverlay(overlayRef.current)) {
        listOriginRef.current = overlayRef.current;
      }
      setActiveSessionId(sessionId);
      setOverlay('session');
      slideIn();
    },
    [slideIn],
  );

  const openChatWithDraft = useCallback(
    (message: string) => {
      listOriginRef.current = null;
      setChatDraft(message);
      setActiveTab('chat');
      animateHome();
    },
    [animateHome],
  );

  return {
    activeSessionId,
    activeTab,
    chatDraft,
    closeOverlay,
    finishSessionToList,
    openChatWithDraft,
    openDay,
    openOverlay,
    openProgress,
    openScheduledTest,
    openSession,
    overlay,
    progressMode,
    selectedDay,
    selectedDayView,
    selectedScheduleId,
    setActiveTab,
    slideX,
  };
}

function useClientNotification(openSession: (sessionId: string) => void): void {
  const target = useNotificationTargetStore((state) => state.target);
  const clear = useNotificationTargetStore((state) => state.clear);
  useEffect(() => {
    if (target?.kind !== 'client-session') {
      return;
    }
    openSession(target.sessionId);
    clear();
  }, [clear, openSession, target]);
}

function dispatchMoreMenu(
  id: MoreMenuId,
  openOverlay: (id: OverlayId) => void,
  openProgress: (mode: ProgressMode) => void,
): void {
  if (id === 'help') openOverlay('help');
  else if (id === 'glossary') openOverlay('glossary');
  else if (id === 'incidents') openOverlay('incidents');
  else if (id === 'calendar') openOverlay('calendar');
  else if (id === 'measures') openOverlay('measures');
  else if (id === 'physicalTests') openOverlay('physicalTests');
  else if (id === 'planning') openOverlay('planning');
  else if (id === 'library') openOverlay('library');
  else if (id === 'notes') openOverlay('notes');
  else if (id === 'tools') openOverlay('tools');
  else if (id === 'volume') openProgress('volume');
}

const ANDROID_INSET = { paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0 };

export function ClientShell(): React.JSX.Element {
  return (
    <WorkoutGuideProvider>
      <ClientShellBody />
    </WorkoutGuideProvider>
  );
}

function ClientShellBody(): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  const st = useShellState();
  const [moodTab, setMoodTab] = useState<JournalTab | undefined>(undefined);
  useHardwareBack(st);
  useClientNotification(st.openSession);
  usePendingDraftFlush();
  usePresenceHeartbeat();
  useGlobalRestWatcher(st.overlay === 'session');
  const showBottomNav = st.overlay === null;

  return (
    <SafeAreaView style={[s.root, ANDROID_INSET]}>
      {st.activeTab === 'home' && (
        <HomeHub
          onOpenDay={st.openDay}
          onOpenLoad={() => {
            setMoodTab('load');
            st.openOverlay('mood');
          }}
          onOpenMood={() => {
            setMoodTab(undefined);
            st.openOverlay('mood');
          }}
          onOpenNutrition={() => st.setActiveTab('nutrition')}
          onOpenProfile={() => st.openOverlay('profile')}
          onOpenProgress={() => st.openProgress('progress')}
          onOpenRoutine={() => st.setActiveTab('routine')}
          onOpenSession={st.openSession}
          onOpenToday={() => st.openOverlay('calendar')}
        />
      )}
      {st.activeTab === 'routine' && (
        <View style={s.tabBody}>
          <RoutineScreen
            onClose={() => st.setActiveTab('home')}
            onOpenSession={st.openSession}
            onOpenTest={st.openScheduledTest}
            onSelectDay={st.openDay}
          />
        </View>
      )}
      {st.activeTab === 'nutrition' && (
        <View style={s.tabBody}>
          <NutritionPlanScreen onClose={() => st.setActiveTab('home')} onOpenShopping={() => st.openOverlay('shopping')} />
        </View>
      )}
      {st.activeTab === 'chat' && <ChatScreen embedded initialMessage={st.chatDraft} />}
      {st.activeTab === 'more' && <MoreScreen onNavigate={(id) => dispatchMoreMenu(id, st.openOverlay, st.openProgress)} />}

      <ClientIntakeGate />
      <MorningCheckinGate />
      {st.overlay === 'help' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <WorkoutHelpScreen onClose={st.closeOverlay} />
        </Animated.View>
      )}
      {st.overlay === 'glossary' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <ClientGlossaryScreen onClose={st.closeOverlay} />
        </Animated.View>
      )}
      {st.overlay === 'tools' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <ClientToolsScreen onClose={st.closeOverlay} />
        </Animated.View>
      )}

      {showBottomNav ? (
        <BottomNav
          active={st.activeTab}
          labels={{
            chat: t('mobile.tab.chat'),
            home: t('mobile.client.home.tab'),
            more: t('mobile.client.more.tab'),
            nutrition: t('mobile.client.tab.nutrition'),
            routine: t('mobile.client.tab.routine'),
          }}
          onChange={st.setActiveTab}
        />
      ) : null}

      {st.overlay === 'profile' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <ProfilePanel onClose={st.closeOverlay} onOpenMeasures={() => st.openOverlay('measures')} />
        </Animated.View>
      )}
      {st.overlay === 'routine' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <RoutineScreen
            onClose={st.closeOverlay}
            onOpenSession={st.openSession}
            onOpenTest={st.openScheduledTest}
            onSelectDay={st.openDay}
          />
        </Animated.View>
      )}
      {st.overlay === 'routineDay' && st.selectedDay !== null && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <RoutineDayPreviewPanel
            day={st.selectedDay}
            onClose={st.closeOverlay}
            onOpenSession={st.openSession}
            view={st.selectedDayView}
          />
        </Animated.View>
      )}
      {st.overlay === 'session' && st.activeSessionId !== null && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <TodaySessionScreen
            onClose={st.closeOverlay}
            onFinishedDay={st.finishSessionToList}
            sessionId={st.activeSessionId}
          />
        </Animated.View>
      )}
      {st.overlay === 'progress' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          {st.progressMode === 'volume' ? (
            <ProgressScreen mode={st.progressMode} onClose={st.closeOverlay} />
          ) : (
            <ClientProgressScreen onClose={st.closeOverlay} />
          )}
        </Animated.View>
      )}
      {st.overlay === 'measures' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <ClientMeasuresScreen onClose={st.closeOverlay} />
        </Animated.View>
      )}
      {st.overlay === 'mood' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <ClientMoodScreen initialTab={moodTab} onClose={st.closeOverlay} />
        </Animated.View>
      )}
      {st.overlay === 'incidents' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <IncidentsScreen onClose={st.closeOverlay} />
        </Animated.View>
      )}
      {st.overlay === 'calendar' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <ClientCalendarScreen
            onClose={st.closeOverlay}
            onOpenPlanDay={st.openDay}
            onOpenSession={st.openSession}
            onOpenTest={st.openScheduledTest}
          />
        </Animated.View>
      )}
      {st.overlay === 'planning' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <ClientPlanningScreen onClose={st.closeOverlay} onSelectDay={st.openDay} />
        </Animated.View>
      )}
      {st.overlay === 'library' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <ClientLibraryScreen onClose={st.closeOverlay} />
        </Animated.View>
      )}
      {st.overlay === 'notes' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <ClientNotesScreen onClose={st.closeOverlay} />
        </Animated.View>
      )}
      {st.overlay === 'nutrition' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <NutritionPlanScreen onClose={st.closeOverlay} onOpenShopping={() => st.openOverlay('shopping')} />
        </Animated.View>
      )}
      {st.overlay === 'shopping' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <ShoppingListScreen onClose={() => st.openOverlay('nutrition')} />
        </Animated.View>
      )}
      {st.overlay === 'scheduledTest' && st.selectedScheduleId !== null && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <ScheduledTestScreen
            onClose={st.closeOverlay}
            onOpenHistory={() => st.openOverlay('physicalTests')}
            scheduleId={st.selectedScheduleId}
          />
        </Animated.View>
      )}
      {st.overlay === 'physicalTests' && (
        <Animated.View style={[s.fullOverlay, { transform: [{ translateX: st.slideX }] }]}>
          <PhysicalTestsScreen onClose={st.closeOverlay} />
        </Animated.View>
      )}
    </SafeAreaView>
  );
}
