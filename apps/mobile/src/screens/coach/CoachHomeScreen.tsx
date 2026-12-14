import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { ClientListResponse, SessionOutcome } from '@trainerpro/shared';
import { useCoachQuery } from '../../data/hooks/useCoachData';
import { CalendarEditor, CalendarEventCard, type CoachCalendarEvent } from '../../features/coach/CoachCalendarScreen';
import { countClientsWithOpenIncidents } from '../../features/coach/coach-triage-model';
import { CoachPage, CoachButton, CoachStatus } from '../../features/coach/CoachUi';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useCoachCopy } from './coach-copy';
import {
  buildTodaySessions,
  formatCoachLongDate,
  resolveCoachNextAction,
  type CoachNextAction,
  type TodaySessionItem,
} from './coach-home.helpers';

type Props = {
  onClients: () => void;
  onCreate: () => void;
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
  const incidents =
    useCoachQuery<Array<{ id: string; clientId: string; status: string; description: string }>>('/incidents');
  const open = countClientsWithOpenIncidents(incidents.data ?? []);
  const { otherEvents, sessions } = useMemo(
    () => buildTodaySessions(agenda.data?.data ?? [], clients.data?.items ?? []),
    [agenda.data?.data, clients.data?.items],
  );
  const nextAction = useMemo(
    () =>
      resolveCoachNextAction({
        clientsCount: clients.data?.items.length ?? 0,
        openIncidents: open,
        sessions,
      }),
    [clients.data?.items.length, open, sessions],
  );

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
      <Text style={styles.title}>{c('today')}</Text>
      <Text style={styles.subtitle}>{formatCoachLongDate(now)}</Text>
      <CoachStatsRow
        clientsCount={clients.data?.items.length ?? '–'}
        onClients={props.onClients}
        onIncidents={() => props.onOpen('incidents')}
        openIncidents={open}
      />
      <CoachStatus query={clients} />
      <CoachStatus query={incidents} />
      <PrimaryNextActionButton action={nextAction} {...props} />
      <TodaySessionsSection
        agendaQuery={agenda}
        onEdit={setEditing}
        onOpenClient={props.onOpenClient}
        onOpenSession={props.onOpenSession}
        sessions={sessions}
      />
      {otherEvents.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>{c('otherEventsToday')}</Text>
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
      <Text style={styles.sectionTitle}>{c('quick')}</Text>
      <CoachButton label={c('newClient')} onPress={props.onCreate} variant={'secondary'} />
      <CoachButton label={c('routines')} onPress={() => props.onOpen('routines')} variant={'secondary'} />
      <CoachButton label={c('nutrition')} onPress={() => props.onOpen('nutrition')} variant={'secondary'} />
    </CoachPage>
  );
}

function CoachStatsRow(props: {
  clientsCount: number | string;
  onClients: () => void;
  onIncidents: () => void;
  openIncidents: number;
}): React.JSX.Element {
  const c = useCoachCopy();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.stats}>
      <Pressable onPress={props.onClients} style={styles.stat}>
        <Text style={styles.value}>{props.clientsCount}</Text>
        <Text style={styles.subtitle}>{c('clients')}</Text>
      </Pressable>
      <Pressable onPress={props.onIncidents} style={styles.stat}>
        <Text style={styles.value}>{props.openIncidents}</Text>
        <Text style={styles.subtitle}>{c('clientsOpenIncidents')}</Text>
      </Pressable>
    </View>
  );
}

function PrimaryNextActionButton(props: Props & { action: CoachNextAction }): React.JSX.Element {
  const c = useCoachCopy();
  const { action } = props;
  if (action.kind === 'incidents') {
    return <CoachButton label={c('reviewIncidents')} onPress={() => props.onOpen('incidents')} />;
  }
  if (action.kind === 'session') {
    const label = action.clientName ? `${c('viewSession')} · ${action.clientName}` : c('viewSession');
    return <CoachButton label={label} onPress={() => props.onOpenSession(action.sessionId)} />;
  }
  if (action.kind === 'create-client') {
    return <CoachButton label={c('newClient')} onPress={props.onCreate} />;
  }
  return <CoachButton label={c('openCalendar')} onPress={() => props.onOpen('calendar')} />;
}

function TodaySessionsSection(props: {
  agendaQuery: ReturnType<typeof useCoachQuery<{ data: CoachCalendarEvent[] }>>;
  onEdit: (event: CoachCalendarEvent) => void;
  onOpenClient: (clientId: string) => void;
  onOpenSession: (sessionId: string) => void;
  sessions: TodaySessionItem[];
}): React.JSX.Element {
  const c = useCoachCopy();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{c('todaySessions')}</Text>
      <CoachStatus query={props.agendaQuery} />
      {!props.agendaQuery.isLoading && !props.agendaQuery.isError && props.sessions.length === 0 ? (
        <Text style={styles.subtitle}>{c('noSessionsToday')}</Text>
      ) : null}
      {props.sessions.map((item) => (
        <TodaySessionRow
          item={item}
          key={item.id}
          onEdit={() => props.onEdit(item.event)}
          onPress={() => {
            if (item.sessionId) props.onOpenSession(item.sessionId);
            else if (item.clientId) props.onOpenClient(item.clientId);
            else props.onEdit(item.event);
          }}
        />
      ))}
    </View>
  );
}

function TodaySessionRow(props: { item: TodaySessionItem; onEdit: () => void; onPress: () => void }): React.JSX.Element {
  const { t } = useTranslation();
  const c = useCoachCopy();
  const styles = useThemedStyles(createStyles);
  const { item } = props;
  const tone = outcomeBadgeTone(item.outcome, styles);
  return (
    <Pressable onPress={props.onPress} style={({ pressed }) => [styles.sessionRow, pressed && styles.sessionPressed]}>
      <View style={styles.sessionInfo}>
        <Text style={styles.sessionClient}>{item.clientName || c('clientFallback')}</Text>
        <Text style={styles.sessionMeta}>{[item.title || c('sessions'), item.time].filter(Boolean).join(' · ')}</Text>
      </View>
      <View style={[styles.badge, tone.bg]}>
        <Text style={[styles.badgeText, tone.fg]}>{t(`training.outcome.${item.outcome}`)}</Text>
      </View>
      <Pressable hitSlop={8} onPress={props.onEdit} style={styles.editChip}>
        <Text style={styles.editChipText}>{c('editShort')}</Text>
      </Pressable>
    </Pressable>
  );
}

function outcomeBadgeTone(outcome: SessionOutcome, styles: ReturnType<typeof createStyles>) {
  if (outcome === 'done') return { bg: styles.badgeSuccess, fg: styles.badgeSuccessText };
  if (outcome === 'in_progress') return { bg: styles.badgeInfo, fg: styles.badgeInfoText };
  if (outcome === 'incomplete') return { bg: styles.badgeWarn, fg: styles.badgeWarnText };
  return { bg: styles.badgeNeutral, fg: styles.badgeNeutralText };
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    badge: { borderRadius: t.radiusFull, paddingHorizontal: 10, paddingVertical: 4 },
    badgeInfo: { backgroundColor: t.accentSoft },
    badgeInfoText: { color: t.accentText },
    badgeNeutral: { backgroundColor: t.bgSoft, borderColor: t.border, borderWidth: 1 },
    badgeNeutralText: { color: t.textMuted },
    badgeSuccess: { backgroundColor: t.emeraldSoft },
    badgeSuccessText: { color: t.success },
    badgeText: { fontSize: 11, fontWeight: '700' },
    badgeWarn: { backgroundColor: t.redSoft },
    badgeWarnText: { color: t.orange },
    editChip: {
      borderColor: t.border,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    editChipText: { color: t.textMuted, fontSize: 11, fontWeight: '600' },
    section: { gap: 10 },
    sectionTitle: { color: t.textStrong, fontSize: 17, fontWeight: '800', marginTop: 4 },
    sessionClient: { color: t.textStrong, fontSize: 15, fontWeight: '700' },
    sessionInfo: { flex: 1, gap: 2 },
    sessionMeta: { color: t.textMuted, fontSize: 12 },
    sessionPressed: { opacity: 0.85 },
    sessionRow: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusLg,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    stat: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusLg,
      borderWidth: 1,
      flex: 1,
      gap: 6,
      padding: 18,
    },
    stats: { flexDirection: 'row', gap: 12 },
    subtitle: { color: t.textMuted, fontSize: 14 },
    title: { color: t.textStrong, fontSize: 20, fontWeight: '800' },
    value: { color: t.accentText, fontSize: 28, fontWeight: '800' },
  });
}
