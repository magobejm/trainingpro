import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Triage } from '../../features/coach/coach-triage-model';
import { CoachNavRow, CoachSectionLabel } from '../../features/coach/CoachRows';
import { CoachStatus } from '../../features/coach/CoachUi';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import type { useCoachCopy } from './coach-copy';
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
  const groups = namedQueues(triage, c);
  return (
    <View style={styles.stack}>
      <Queue
        title={c('queueChat')}
        empty={c('queueEmpty')}
        rows={(triage?.chat ?? []).map((row) => ({
          detail: c('unreadSince', { date: shortDate(row.since) }),
          id: row.clientId,
          name: row.name,
          onPress: () => props.onChat(row.clientId),
        }))}
      />
      <Queue
        title={c('queueIncidents')}
        empty={c('queueEmpty')}
        rows={(triage?.incidents ?? []).map((row) => ({
          detail: t('coachWorkspace.severity.' + row.severity, { defaultValue: row.severity }),
          id: row.id,
          name: row.name,
          onPress: () => props.onIncident(row.id),
        }))}
      />
      <CoachSectionLabel>{c('todaySessions')}</CoachSectionLabel>
      <CoachStatus query={props.agenda} />
      {props.agenda.isLoading ? <Text style={styles.note}>{c('calendarLoading')}</Text> : null}
      {props.agenda.isError ? <Text style={styles.note}>{c('calendarUnavailable')}</Text> : null}
      {!props.agenda.isLoading && !props.agenda.isError && props.sessions.length === 0 ? (
        <Text style={styles.note}>{c('noSessionsToday')}</Text>
      ) : null}
      {props.sessions.map((item) => (
        <CoachNavRow
          key={item.id}
          onPress={() => {
            if (item.sessionId) props.onSession(item.sessionId);
            else if (item.clientId) props.onClient(item.clientId);
          }}
          subtitle={[item.title, item.time].filter(Boolean).join(' · ')}
          title={item.clientName || c('clientFallback')}
        />
      ))}
      <Queue
        empty={c('queueEmpty')}
        rows={groups.motivation.map((row) => ({ ...row, onPress: () => props.onClient(row.clientId) }))}
        title={c('queueMotivation')}
      />
      <Queue
        empty={c('queueEmpty')}
        rows={groups.plan.map((row) => ({ ...row, onPress: () => props.onClient(row.clientId) }))}
        title={c('queuePlan')}
      />
      <Queue
        empty={c('queueEmpty')}
        rows={groups.followups.map((row) => ({ ...row, onPress: () => props.onClient(row.clientId) }))}
        title={c('queueFollowups')}
      />
    </View>
  );
}

function namedQueues(triage: Triage | undefined, c: Copy) {
  const row = (clientId: string, detail: string, id: string, name: string) => ({ clientId, detail, id, name });
  return {
    followups: [
      ...(triage?.followups ?? []).map((item) =>
        row(item.clientId, [item.dueDate, item.note].filter(Boolean).join(' · '), item.id, item.name),
      ),
      ...(triage?.calls ?? []).map((item) => row(item.clientId, item.time, item.id, item.name)),
    ],
    motivation: [
      ...(triage?.mood ?? []).map((item) => row(item.clientId, moodLine(item, c), 'mood-' + item.clientId, item.name)),
      ...(triage?.adherence ?? []).map((item) =>
        row(item.clientId, adherenceLine(item, c), 'adherence-' + item.clientId, item.name),
      ),
      ...(triage?.reports ?? []).map((item) => row(item.clientId, item.weekStart, item.id, item.name)),
      ...(triage?.wearableSignals ?? []).map((item) =>
        row(item.clientId, wearableLine(item), 'wearable-' + item.clientId, item.name),
      ),
    ],
    plan: [
      ...(triage?.routines ?? []).map((item) =>
        row(item.clientId, routineDetail(item, c), 'routine-' + item.clientId, item.name),
      ),
      ...(triage?.nutrition ?? []).map((item) =>
        row(item.clientId, c('noNutrition'), 'nutrition-' + item.clientId, item.name),
      ),
    ],
  };
}

function Queue(props: {
  empty: string;
  rows: Array<{ detail: string; id: string; name: string; onPress: () => void }>;
  title: string;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.stack}>
      <CoachSectionLabel>{props.title}</CoachSectionLabel>
      {props.rows.length === 0 ? <Text style={styles.note}>{props.empty}</Text> : null}
      {props.rows.map((row) => (
        <CoachNavRow key={row.id} onPress={row.onPress} subtitle={row.detail} title={row.name} />
      ))}
    </View>
  );
}

function routineDetail(row: Triage['routines'][number], c: Copy): string {
  if (row.kind === 'noRoutine') return c('noRoutine');
  if (row.kind === 'noCalendar') return c('noCalendar');
  if (row.kind === 'ending') return c('daysLeft', { count: row.daysLeft ?? 0 });
  return row.kind;
}

function shortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, { day: 'numeric', hour: '2-digit', minute: '2-digit', month: 'short' });
}

function moodLine(row: Triage['mood'][number], c: Copy): string {
  return row.motivation == null ? c('queueMotivation') : c('reasonMood', { mood: row.motivation });
}

function adherenceLine(row: Triage['adherence'][number], c: Copy): string {
  const ratio = row.weekAdherence;
  const percent = ratio == null ? null : Math.round(ratio <= 1 ? ratio * 100 : ratio);
  const parts = [
    percent == null ? '' : c('reasonAdherence', { percent }),
    row.daysWithoutWorkout == null ? '' : c('reasonInactive', { days: row.daysWithoutWorkout }),
  ].filter(Boolean);
  return parts.join(' · ');
}

function wearableLine(row: { hrvMs: number | null; sleepMinutes: number | null }): string {
  const parts = [
    row.sleepMinutes != null ? (row.sleepMinutes / 60).toFixed(1) + ' h' : '',
    row.hrvMs != null ? Math.round(row.hrvMs) + ' ms' : '',
  ].filter(Boolean);
  return parts.join(' · ');
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    note: { color: t.textMuted, fontSize: 14 },
    stack: { gap: 10 },
  });
}
