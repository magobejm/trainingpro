import { ToastProvider } from '@trainerpro/ui';
import React from 'react';
import { Animated, BackHandler, KeyboardAvoidingView, Platform, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ClientView } from '@trainerpro/shared';
import { useCoachQuery } from '../../data/hooks/useCoachData';
import { usePresenceHeartbeat } from '../../data/hooks/useChatPresence';
import { useLogout } from '../../data/hooks/useAuthMutations';
import { useNotificationTargetStore } from '../../store/notification-target.store';
import { useAuthStore } from '../../store/auth.store';
import { CoachIncidentView } from '../../features/coach/CoachIncidentsScreen';
import { CoachSessionView } from '../../features/coach/CoachProgressScreen';
import { CoachHomeScreen } from '../../screens/coach/CoachHomeScreen';
import { CoachClientsScreen } from '../../screens/coach/CoachClientsScreen';
import { CoachInboxScreen } from '../../screens/coach/CoachInboxScreen';
import { ClientProfileScreen, CoachClientCreateScreen } from '../../screens/coach/ClientProfileScreen';
import { useCoachCopy, type CoachCopyKey } from '../../screens/coach/coach-copy';
import { ChatScreen } from '../../screens/shared/ChatScreen';
import { CoachFeatureScreen } from '../../features/coach/CoachFeatureScreen';
import { CoachNavRow, CoachSectionLabel } from '../../features/coach/CoachRows';
import { CoachPage, CoachButton } from '../../features/coach/CoachUi';
import { CoachRouteVisibleContext } from './route-visibility';
import { BottomNav, BackHeader, IconCalendar, IconChat, IconHome, IconMenu, IconUsers } from '../../theme/primitives';
import { overlaySafeAreaPadding, shellSafeAreaPadding } from '../../theme/safe-area';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import {
  backCoachRoute,
  backCoachRouteIfCurrent,
  coachNotificationRoute,
  initialCoachNavigation,
  openCoachRoute,
  selectCoachTab,
  type CoachRoute,
  type CoachTab,
} from './coach-navigation';

export function CoachShell(): React.JSX.Element {
  const userId = useAuthStore((state) => state.userId);
  const c = useCoachCopy();
  return (
    <ToastProvider dismissLabel={c('dismiss')}>
      <CoachWorkspace key={userId ?? 'signed-out'} />
    </ToastProvider>
  );
}
function CoachWorkspace(): React.JSX.Element {
  usePresenceHeartbeat();
  const c = useCoachCopy();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const [navigation, setNavigation] = React.useState(initialCoachNavigation);
  const target = useNotificationTargetStore((state) => state.target);
  const clear = useNotificationTargetStore((state) => state.clear);
  const route = navigation.stack[navigation.stack.length - 1];
  const fade = useCoachTransition(navigation.tab, navigation.stack.length);
  const open = React.useCallback((next: CoachRoute) => setNavigation((current) => openCoachRoute(current, next)), []);
  const back = React.useCallback(() => setNavigation(backCoachRoute), []);
  const onOpen = React.useCallback(
    (feature: string, clientId?: string) => open({ kind: 'feature', feature, clientId }),
    [open],
  );
  React.useEffect(() => {
    const next = coachNotificationRoute(target);
    if (next) {
      open(next);
      clear();
    }
  }, [clear, open, target]);
  useCoachBackHandler(navigation, back, setNavigation);
  const select = (tab: CoachTab) => setNavigation((current) => selectCoachTab(current, tab));
  const body =
    navigation.tab === 'home' ? (
      <CoachHomeScreen
        onChat={(clientId) => open({ kind: 'chat', clientId })}
        onOpen={onOpen}
        onClients={() => select('clients')}
        onCreate={() => open({ kind: 'client-create' })}
        onIncident={(incidentId) => open({ kind: 'incident', incidentId })}
        onOpenClient={(clientId) => open({ kind: 'client', clientId })}
        onOpenSession={(sessionId) => open({ kind: 'session', sessionId })}
      />
    ) : navigation.tab === 'clients' ? (
      <CoachClientsScreen
        onSelect={(clientId) => open({ kind: 'client', clientId })}
        onCreate={() => open({ kind: 'client-create' })}
      />
    ) : navigation.tab === 'chat' ? (
      <CoachInboxScreen onOpen={(clientId) => open({ kind: 'chat', clientId })} />
    ) : navigation.tab === 'calendar' ? (
      <CoachFeatureScreen feature={'calendar'} onOpen={onOpen} />
    ) : (
      <CoachMore onOpen={onOpen} />
    );
  const insets = useSafeAreaInsets();
  const rootPadding = route
    ? overlaySafeAreaPadding(insets, Platform.OS, StatusBar.currentHeight)
    : shellSafeAreaPadding(insets, Platform.OS, StatusBar.currentHeight);
  return (
    <View style={[styles.root, rootPadding]}>
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {route ? <BackHeader title={c('back')} onBack={back} /> : null}
        <Animated.View style={[styles.body, { opacity: fade }]}>
          <View style={[styles.body, route && styles.hidden]}>
            <CoachRouteVisibleContext.Provider value={!route}>{body}</CoachRouteVisibleContext.Provider>
          </View>
          {navigation.stack.map((entry, index) => (
            <View
              key={index + JSON.stringify(entry)}
              style={[styles.body, index !== navigation.stack.length - 1 && styles.hidden]}
            >
              <CoachRouteVisibleContext.Provider value={index === navigation.stack.length - 1}>
                <CoachDetail
                  route={entry}
                  open={open}
                  onOpen={onOpen}
                  back={() => setNavigation((current) => backCoachRouteIfCurrent(current, entry))}
                />
              </CoachRouteVisibleContext.Provider>
            </View>
          ))}
        </Animated.View>
        {!route ? <CoachBottomNav active={navigation.tab} onChange={select} c={c} theme={theme} /> : null}
      </KeyboardAvoidingView>
    </View>
  );
}
function CoachBottomNav({
  active,
  onChange,
  c,
  theme,
}: {
  active: CoachTab;
  onChange: (tab: CoachTab) => void;
  c: ReturnType<typeof useCoachCopy>;
  theme: MobileTheme;
}): React.JSX.Element {
  return (
    <BottomNav<CoachTab>
      active={active}
      onChange={onChange}
      labels={{
        home: c('home'),
        clients: c('clients'),
        calendar: c('calendar'),
        chat: c('chat'),
        more: c('more'),
      }}
      items={[
        { id: 'home', icon: <IconHome size={20} color={active === 'home' ? theme.accentText : theme.textMuted} /> },
        {
          id: 'clients',
          icon: <IconUsers size={20} color={active === 'clients' ? theme.accentText : theme.textMuted} />,
        },
        {
          id: 'calendar',
          icon: <IconCalendar size={20} color={active === 'calendar' ? theme.accentText : theme.textMuted} />,
        },
        { id: 'chat', icon: <IconChat size={20} color={active === 'chat' ? theme.accentText : theme.textMuted} /> },
        { id: 'more', icon: <IconMenu size={20} color={active === 'more' ? theme.accentText : theme.textMuted} /> },
      ]}
    />
  );
}
function useCoachBackHandler(
  navigation: ReturnType<typeof initialCoachNavigation>,
  back: () => void,
  setNavigation: React.Dispatch<React.SetStateAction<ReturnType<typeof initialCoachNavigation>>>,
): void {
  React.useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (navigation.stack.length) {
        back();
        return true;
      }
      if (navigation.tab !== 'home') {
        setNavigation((current) => selectCoachTab(current, 'home'));
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [back, navigation, setNavigation]);
}
function useCoachTransition(tab: CoachTab, depth: number) {
  const fade = React.useRef(new Animated.Value(1)).current;
  React.useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 160, useNativeDriver: true }).start();
  }, [fade, tab, depth]);
  return fade;
}
function CoachDetail(props: {
  route: CoachRoute;
  open: (route: CoachRoute) => void;
  onOpen: (feature: string, clientId?: string) => void;
  back: () => void;
}) {
  const route = props.route;
  if (route.kind === 'client')
    return (
      <ClientProfileScreen
        clientId={route.clientId}
        onOpen={props.onOpen}
        onChat={(clientId) => props.open({ kind: 'chat', clientId })}
        onSession={(sessionId) => props.open({ kind: 'session', sessionId })}
        onArchived={props.back}
      />
    );
  if (route.kind === 'client-create')
    return <CoachClientCreateScreen onCreated={(clientId) => props.open({ kind: 'client', clientId })} />;
  if (route.kind === 'chat') return <CoachChat clientId={route.clientId} />;
  if (route.kind === 'session') return <CoachSessionView sessionId={route.sessionId} />;
  if (route.kind === 'incident') return <CoachIncidentView incidentId={route.incidentId} onBack={props.back} />;
  return (
    <CoachFeatureScreen
      feature={route.feature}
      clientId={route.clientId}
      onOpen={props.onOpen}
      onClient={(clientId) => props.open({ kind: 'client', clientId })}
      onChat={(clientId) => props.open({ kind: 'chat', clientId })}
      onIncident={(incidentId) => props.open({ kind: 'incident', incidentId })}
    />
  );
}
function CoachChat({ clientId }: { clientId: string }) {
  const client = useCoachQuery<ClientView>('/clients/' + clientId);
  return (
    <ChatScreen
      clientId={clientId}
      interlocutorName={client.data ? [client.data.firstName, client.data.lastName].join(' ') : undefined}
    />
  );
}
const MORE_GROUPS = [
  { label: 'morePlanning' as const, items: ['planning', 'warmups', 'nutrition', 'notes', 'incidents', 'triage'] as const },
  { label: 'moreLibrary' as const, items: ['library', 'foods', 'routines'] as const },
  {
    label: 'moreAccount' as const,
    items: ['help', 'notifications', 'evaluator', 'glossary', 'preferences', 'account', 'passwordChange'] as const,
  },
];

function CoachMore(props: { onOpen: (feature: string, clientId?: string) => void }) {
  const c = useCoachCopy();
  const logout = useLogout();
  return (
    <CoachPage title={c('more')}>
      {MORE_GROUPS.map((group) => (
        <React.Fragment key={group.label}>
          <CoachSectionLabel>{c(group.label)}</CoachSectionLabel>
          {group.items.map((feature) => (
            <CoachNavRow key={feature} onPress={() => props.onOpen(feature)} title={moreTitle(c, feature)} />
          ))}
        </React.Fragment>
      ))}
      <CoachButton danger label={c('logout')} onPress={logout} />
    </CoachPage>
  );
}

function moreTitle(c: ReturnType<typeof useCoachCopy>, feature: string): string {
  if (feature === 'planning') return c('planner');
  return c(feature as CoachCopyKey);
}
function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: t.bgSoft,
    },
    hidden: { display: 'none' },
    body: { flex: 1, minHeight: 0 },
  });
}
