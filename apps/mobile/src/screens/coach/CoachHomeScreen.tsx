import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ClientListResponse } from '@trainerpro/shared';
import { useCoachQuery } from '../../data/hooks/useCoachData';
import { finishStartupTrace, resolveStartupCacheHit } from '../../data/startup-metrics';
import { CalendarEditor, CalendarEventCard, type CoachCalendarEvent } from '../../features/coach/CoachCalendarScreen';
import { CoachNavRow, CoachSectionLabel } from '../../features/coach/CoachRows';
import type { Triage } from '../../features/coach/coach-triage-model';
import { CoachPage, CoachButton, CoachStatus } from '../../features/coach/CoachUi';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useCoachCopy } from './coach-copy';
import { CoachHomeQueues } from './coach-home-queues';
import { buildTodaySessions, formatCoachLongDate } from './coach-home.helpers';

type Props = {
  onChat: (clientId: string) => void;
  onClients: () => void;
  onCreate: () => void;
  onIncident: (incidentId: string) => void;
  onOpen: (feature: string, clientId?: string) => void;
  onOpenClient: (clientId: string) => void;
  onOpenSession: (sessionId: string) => void;
};

export function CoachHomeScreen(props: Props): React.JSX.Element {
  const c = useCoachCopy();
  const styles = useThemedStyles(createStyles);
  const [editing, setEditing] = useState<CoachCalendarEvent | null>(null);
  const now = useMemo(() => new Date(), []);
  const date = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join(
    '-',
  );
  const agenda = useCoachQuery<{ data: CoachCalendarEvent[] }>(
    '/calendar?' + new URLSearchParams({ dateFrom: date, dateTo: date }),
  );
  const clients = useCoachQuery<ClientListResponse>('/clients');
  const triage = useCoachQuery<Triage>('/coach/triage');
  useEffect(() => {
    if (!agenda.data || !clients.data || !triage.data) return;
    finishStartupTrace({
      cacheHit: resolveStartupCacheHit([agenda, clients, triage]),
      role: 'coach',
      screen: 'coach_home',
    });
  }, [agenda, clients, triage]);
  const { otherEvents, sessions } = useMemo(
    () => buildTodaySessions(agenda.data?.data ?? [], clients.data?.items ?? []),
    [agenda.data?.data, clients.data?.items],
  );
  const pending =
    (triage.data?.chat.length ?? 0) +
    (triage.data?.incidents.length ?? 0) +
    (triage.data?.routines.length ?? 0) +
    (triage.data?.nutrition.length ?? 0) +
    (triage.data?.followups?.length ?? 0);

  if (editing) {
    return (
      <CalendarEditor
        clientId={editing.clientId ?? undefined}
        event={editing}
        initialDate={editing.date.slice(0, 10)}
        onClose={() => setEditing(null)}
      />
    );
  }

  return (
    <CoachPage title={c('home')}>
      <View style={styles.todayCard}>
        <Text style={styles.todayDate}>{formatCoachLongDate(now)}</Text>
        <Text style={styles.todayFocus}>{c('today')}</Text>
        <Text style={styles.todayMeta}>{c('pendingCount', { count: pending })}</Text>
      </View>
      <CoachStatus query={triage} />
      <CoachHomeQueues
        agenda={agenda}
        c={c}
        onChat={props.onChat}
        onClient={props.onOpenClient}
        onIncident={props.onIncident}
        onSession={props.onOpenSession}
        sessions={sessions}
        triage={triage.data}
      />
      {otherEvents.length > 0 ? (
        <>
          <CoachSectionLabel>{c('otherEventsToday')}</CoachSectionLabel>
          {otherEvents.map((item) => (
            <CalendarEventCard
              event={item}
              key={item.id}
              onEdit={setEditing}
              onOpen={props.onOpen}
              onOpenSession={props.onOpenSession}
            />
          ))}
        </>
      ) : null}
      <CoachSectionLabel>{c('quick')}</CoachSectionLabel>
      <CoachButton label={c('newClient')} onPress={props.onCreate} />
      <CoachNavRow title={c('clients')} onPress={props.onClients} />
      <CoachNavRow title={c('planner')} onPress={() => props.onOpen('planning')} />
      <CoachNavRow title={c('nutrition')} onPress={() => props.onOpen('nutrition')} />
    </CoachPage>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    todayCard: { backgroundColor: t.bgNavy, borderRadius: t.radiusXl, gap: 4, padding: 20 },
    todayDate: { color: t.textOnNavyMuted, fontSize: 13, fontWeight: '600' },
    todayFocus: { color: t.textOnNavy, fontSize: 22, fontWeight: '800' },
    todayMeta: { color: t.textOnNavyMuted, fontSize: 13, fontWeight: '700' },
  });
}
