import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { splitTriageIncidents, type Triage } from '../../features/coach/coach-triage-model';
import { CoachNavRow, CoachSectionLabel } from '../../features/coach/CoachRows';
import { CoachStatus } from '../../features/coach/CoachUi';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import type { CoachCopyKey, useCoachCopy } from './coach-copy';
import { formatCoachChatWhen, incidentQueueDetail, namedCoachHomeQueues, type CoachHomeQueueRow } from './coach-home-day';
import type { TodaySessionItem } from './coach-home.helpers';

type Copy = ReturnType<typeof useCoachCopy>;
type QueryState = { isError: boolean; isLoading: boolean; refetch: () => unknown };

export function CoachHomeQueues(props: {
  agenda: QueryState;
  c: Copy;
  onChat: (clientId: string) => void;
  onClient: (clientId: string) => void;
  onIncident: (incidentId: string) => void;
  onSession: (sessionId: string) => void;
  sessions: TodaySessionItem[];
  triage?: Triage;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const { c, triage } = props;
  const groups = namedCoachHomeQueues(triage, (key, values) => c(key as CoachCopyKey, values));
  const [motivationOpen, setMotivationOpen] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  return (
    <View style={styles.stack}>
      <TodaySessions c={c} props={props} styles={styles} />
      <Queue
        title={c('queueChat')}
        empty={c('queueEmpty')}
        rows={(triage?.chat ?? []).map((row) => ({
          detail: c('unreadSince', { date: formatCoachChatWhen(row.since) }),
          id: row.clientId,
          name: row.name,
          onPress: () => props.onChat(row.clientId),
        }))}
      />
      <Queue
        title={c('queueIncidents')}
        empty={c('queueEmpty')}
        subtitleLines={2}
        rows={splitTriageIncidents(triage?.incidents).recent.map((row) => ({
          detail: incidentQueueDetail(
            t('coachWorkspace.severity.' + row.severity, { defaultValue: row.severity }),
            row.description,
          ),
          id: row.id,
          name: row.name,
          onPress: () => props.onIncident(row.id),
        }))}
      />
      <Queue
        title={c('queueOverdue')}
        empty={c('queueEmpty')}
        subtitleLines={2}
        rows={splitTriageIncidents(triage?.incidents).overdue.map((row) => ({
          detail: incidentQueueDetail(
            t('coachWorkspace.severity.' + row.severity, { defaultValue: row.severity }),
            row.description,
          ),
          id: row.id,
          name: row.name,
          onPress: () => props.onIncident(row.id),
        }))}
      />
      {groups.followups.length > 0 ? (
        <Queue
          empty={c('queueEmpty')}
          rows={groups.followups.map((row) => ({ ...row, onPress: () => props.onClient(row.clientId) }))}
          title={c('queueFollowups')}
        />
      ) : null}
      <BehindQueue
        empty={c('queueEmpty')}
        onClient={props.onClient}
        onToggle={() => setMotivationOpen((open) => !open)}
        open={motivationOpen}
        rows={groups.motivation}
        title={c('queueMotivation')}
        toggle={c('viewMotivation')}
      />
      <BehindQueue
        empty={c('queueEmpty')}
        onClient={props.onClient}
        onToggle={() => setPlansOpen((open) => !open)}
        open={plansOpen}
        rows={groups.plan}
        title={c('queuePlan')}
        toggle={c('viewPlans')}
      />
    </View>
  );
}

function TodaySessions(props: {
  c: Copy;
  props: {
    agenda: QueryState;
    onClient: (clientId: string) => void;
    onSession: (sessionId: string) => void;
    sessions: TodaySessionItem[];
  };
  styles: ReturnType<typeof createStyles>;
}) {
  const { agenda, onClient, onSession, sessions } = props.props;
  return (
    <>
      <CoachSectionLabel>{props.c('todaySessions')}</CoachSectionLabel>
      <CoachStatus query={agenda} />
      {agenda.isLoading ? <Text style={props.styles.note}>{props.c('calendarLoading')}</Text> : null}
      {agenda.isError ? <Text style={props.styles.note}>{props.c('calendarUnavailable')}</Text> : null}
      {!agenda.isLoading && !agenda.isError && sessions.length === 0 ? (
        <Text style={props.styles.note}>{props.c('noSessionsToday')}</Text>
      ) : null}
      {sessions.map((item) => (
        <CoachNavRow
          key={item.id}
          onPress={() => {
            if (item.sessionId) onSession(item.sessionId);
            else if (item.clientId) onClient(item.clientId);
          }}
          subtitle={[item.title, item.time].filter(Boolean).join(' · ')}
          title={item.clientName || props.c('clientFallback')}
        />
      ))}
    </>
  );
}

function BehindQueue(props: {
  empty: string;
  onClient: (clientId: string) => void;
  onToggle: () => void;
  open: boolean;
  rows: CoachHomeQueueRow[];
  title: string;
  toggle: string;
}) {
  if (!props.open) {
    return <CoachNavRow onPress={props.onToggle} subtitle={String(props.rows.length)} title={props.toggle} />;
  }
  return (
    <View>
      <CoachNavRow onPress={props.onToggle} title={props.title} />
      <Queue
        empty={props.empty}
        rows={props.rows.map((row) => ({ ...row, onPress: () => props.onClient(row.clientId) }))}
        title={props.title}
      />
    </View>
  );
}

function Queue(props: {
  empty: string;
  rows: Array<{ detail: string; id: string; name: string; onPress: () => void }>;
  subtitleLines?: number;
  title: string;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.stack}>
      <CoachSectionLabel>{props.title}</CoachSectionLabel>
      {props.rows.length === 0 ? <Text style={styles.note}>{props.empty}</Text> : null}
      {props.rows.map((row) => (
        <CoachNavRow
          key={row.id}
          onPress={row.onPress}
          subtitle={row.detail}
          subtitleNumberOfLines={props.subtitleLines}
          title={row.name}
        />
      ))}
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    note: { color: t.textMuted, fontSize: 14 },
    stack: { gap: 10 },
  });
}
