import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Badge, Button, colors, type BadgeTone } from '@trainerpro/ui';
import { triageStyles as styles } from './CoachTriageScreen.styles';
import { formatDate, NO_WORKOUT_DAYS, RISK_ADHERENCE } from '@trainerpro/shared';
import { AsyncStatus, LoadingState } from '../../components/AsyncStatus';
import { classifyQueryStatus } from '../../data/classify-query-status';
import { useCoachTriage } from '../../data/hooks/useCoachTriage';
import { useCompleteClientFollowup } from '../../data/hooks/useClientFollowups';
import { useReviewIncidentMutation } from '../../data/hooks/useIncidents';
import { OnboardingCard } from '../../components/OnboardingGuide';
import { openTriageChat, openTriageIncident } from './coach-triage-navigation';
import { CoachTriageCard } from './CoachTriageCard';
import { SessionDetailModal } from './progress/SessionDetailModal';
import { ageLabel, buildTriageCard, type TriageCard } from './coach-triage-card';
import type { ShellRoute } from '../../layout/usePersistentShellRoute';
import {
  categoryCount,
  openCount,
  TRIAGE_TABS,
  totalOpenCount,
  type Triage,
  type TriageCategoryId,
  type TriageTabId,
} from './coach-triage.sections';

type Translate = (key: string, options?: Record<string, unknown>) => string;
type Item = {
  card: TriageCard;
  incidentId?: string;
  key: string;
  onAction: () => void;
  onOpen: () => void;
  sessionId?: null | string;
};
type SectionData = { hint?: string; id: TriageCategoryId; items: Item[]; title: string; tone: BadgeTone };

const MAX_ROWS = 6;

export { ageLabel };

export function CoachTriageScreen(props: { onRouteChange: (route: ShellRoute) => void }): React.JSX.Element {
  const { i18n, t } = useTranslation();
  const { collapse, query } = useCoachTriage();
  const complete = useCompleteClientFollowup();
  const review = useReviewIncidentMutation();
  const client = useQueryClient();
  const [tab, setTab] = React.useState<TriageTabId>('chat');
  const [sessionId, setSessionId] = React.useState<null | string>(null);
  const [closingId, setClosingId] = React.useState<null | string>(null);
  const collapsed = query.data?.collapsed ?? [];
  const sections = buildAllSections({
    complete,
    data: query.data,
    go: props.onRouteChange,
    language: i18n.language,
    onClose: setClosingId,
    onSession: setSessionId,
    t,
  });
  const categories = TRIAGE_TABS.find((entry) => entry.id === tab)?.categories ?? [];
  const toggle = (id: TriageCategoryId) =>
    collapse.mutate(collapsed.includes(id) ? collapsed.filter((value) => value !== id) : [...collapsed, id]);
  const failureStatus = classifyQueryStatus({ error: query.error, isError: true, isLoading: false, itemCount: 0 });
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <TriageHeader collapsed={collapsed} data={query.data} t={t} />
      {query.isLoading ? (
        <LoadingState label={t('common.loading')} variant="cards" />
      ) : query.isError && !query.data ? (
        <AsyncStatus
          emptyTitle={''}
          kind={failureStatus === 'ready' ? 'server' : failureStatus}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          {query.isError && query.data ? <TriageErrorBanner onRetry={() => void query.refetch()} t={t} /> : null}
          <TriageTabs data={query.data} onTab={setTab} tab={tab} t={t} />
          <OnboardingCard />
          <View style={styles.grid}>
            {categories.map((id) => {
              const section = sections.find((entry) => entry.id === id);
              return section ? (
                <Section
                  {...section}
                  closingId={closingId}
                  collapsed={collapsed.includes(id)}
                  completing={complete.isPending || review.isPending}
                  count={categoryCount(query.data, id)}
                  key={id}
                  onCancelClose={() => setClosingId(null)}
                  onConfirmClose={(incidentId) => {
                    review.mutate(
                      { id: incidentId },
                      {
                        onSuccess: () => {
                          setClosingId(null);
                          void client.invalidateQueries({ queryKey: ['coach', 'triage'] });
                        },
                      },
                    );
                  }}
                  onToggle={() => toggle(id)}
                  t={t}
                />
              ) : null;
            })}
          </View>
        </>
      )}
      <SessionDetailModal onClose={() => setSessionId(null)} sessionId={sessionId} />
    </ScrollView>
  );
}

function TriageHeader(props: { collapsed: string[]; data: Triage | undefined; t: Translate }): React.JSX.Element {
  return (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{props.t('coach.triage.title')}</Text>
        {props.data ? (
          <Badge
            label={props.t('coach.triage.pending', { count: totalOpenCount(props.data, props.collapsed) })}
            tone="danger"
          />
        ) : null}
      </View>
      <Text style={styles.subtitle}>{props.t('coach.triage.subtitle')}</Text>
    </View>
  );
}

function TriageTabs(props: {
  data: Triage | undefined;
  onTab: (tab: TriageTabId) => void;
  tab: TriageTabId;
  t: Translate;
}): React.JSX.Element {
  return (
    <View accessibilityRole="tablist" style={styles.tabs}>
      {TRIAGE_TABS.map((entry) => (
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: entry.id === props.tab }}
          key={entry.id}
          onPress={() => props.onTab(entry.id)}
          style={[styles.tab, entry.id === props.tab && styles.tabOn]}
        >
          <Text style={[styles.tabText, entry.id === props.tab && styles.tabTextOn]}>
            {props.t(`coach.triage.tab.${entry.id}`)}
          </Text>
          <Badge label={String(openCount(props.data, entry.categories, props.data?.collapsed ?? []))} tone="neutral" />
        </Pressable>
      ))}
    </View>
  );
}

function TriageErrorBanner(props: { onRetry: () => void; t: Translate }): React.JSX.Element {
  return (
    <View accessibilityRole="alert" style={styles.errorBanner}>
      <Text style={styles.errorBannerText}>{props.t('coach.triage.error')}</Text>
      <Button label={props.t('common.retry')} onPress={props.onRetry} size="sm" variant="secondary" />
    </View>
  );
}

function buildAllSections(input: {
  complete: ReturnType<typeof useCompleteClientFollowup>;
  data: Triage | undefined;
  go: (route: ShellRoute) => void;
  language: string;
  onClose: (id: string) => void;
  onSession: (id: string) => void;
  t: Translate;
}): SectionData[] {
  return [
    {
      id: 'followups',
      title: input.t('followups.title'),
      tone: 'warning',
      items: (input.data?.followups ?? []).map((row) => ({
        card: buildTriageCard(
          {
            dueDate: formatDate(`${row.dueDate}T12:00:00`, input.language),
            kind: 'followup',
            name: row.name,
            note: row.note,
          },
          input.t,
          input.language,
        ),
        key: row.id,
        onAction: () => input.complete.mutate({ clientId: row.clientId, id: row.id }),
        onOpen: () => openClient(row.clientId, input.go),
      })),
    },
    ...buildChatSections(input),
    ...buildPlanSections(input),
  ];
}

function buildChatSections(input: {
  data: Triage | undefined;
  go: (route: ShellRoute) => void;
  language: string;
  onClose: (id: string) => void;
  t: Translate;
}): SectionData[] {
  return [
    {
      id: 'chat',
      items: (input.data?.chat ?? []).map((row) => ({
        card: buildTriageCard({ kind: 'chat', name: row.name, since: row.since }, input.t, input.language),
        key: row.clientId,
        onAction: () => openTriageChat(row.clientId, input.go),
        onOpen: () => openTriageChat(row.clientId, input.go),
      })),
      hint: input.t('coach.triage.chatHint'),
      title: input.t('coach.triage.chat'),
      tone: 'danger',
    },
    {
      id: 'incidents',
      items: (input.data?.incidents ?? []).map((row) => ({
        card: buildTriageCard(
          {
            createdAt: row.createdAt,
            description: row.description,
            kind: 'incident',
            name: row.name,
            severity: row.severity,
          },
          input.t,
          input.language,
        ),
        incidentId: row.id,
        key: row.id,
        onAction: () => input.onClose(row.id),
        onOpen: () => openTriageIncident(row.clientId, row.id, input.go),
        sessionId: row.sessionId,
      })),
      title: input.t('coach.triage.incidents'),
      tone: 'warning',
    },
    {
      id: 'calls',
      items: (input.data?.calls ?? []).map((row) => ({
        card: buildTriageCard({ kind: 'call', name: row.name, time: row.time }, input.t, input.language),
        key: row.id,
        onAction: () => input.go('coach.calendar'),
        onOpen: () => input.go('coach.calendar'),
      })),
      title: input.t('coach.triage.calls'),
      tone: 'success',
    },
  ];
}

function buildPlanSections(input: {
  data: Triage | undefined;
  go: (route: ShellRoute) => void;
  language: string;
  onSession: (id: string) => void;
  t: Translate;
}): SectionData[] {
  return [
    profileSection(
      'mood',
      input.t('coach.triage.mood'),
      (input.data?.mood ?? []).map((row) => ({
        clientId: row.clientId,
        key: row.clientId,
        name: row.name,
        what: moodWhat(row, input.t),
      })),
      input,
      input.t('coach.triage.moodHint'),
    ),
    {
      id: 'adherence',
      items: (input.data?.adherence ?? []).map((row) => ({
        card: buildTriageCard(
          {
            daysWithoutWorkout: row.daysWithoutWorkout,
            kind: 'adherence',
            lastSessionId: row.lastSessionId ?? null,
            name: row.name,
            weekAdherence: row.weekAdherence,
          },
          input.t,
          input.language,
        ),
        key: row.clientId,
        onAction: () => (row.lastSessionId ? input.onSession(row.lastSessionId) : openClient(row.clientId, input.go)),
        onOpen: () => openClient(row.clientId, input.go),
        sessionId: row.lastSessionId,
      })),
      hint: input.t('coach.triage.adherenceHint', { days: NO_WORKOUT_DAYS, percent: Math.round(RISK_ADHERENCE * 100) }),
      title: input.t('coach.triage.adherenceTitle'),
      tone: 'danger',
    },
    profileSection(
      'reports',
      input.t('coach.triage.reports'),
      (input.data?.reports ?? []).map((row) => ({
        clientId: row.clientId,
        key: row.id,
        name: row.name,
        what: formatDate(`${row.weekStart}T12:00:00`, input.language),
      })),
      input,
    ),
    profileSection(
      'wearables',
      input.t('coach.triage.wearables'),
      (input.data?.wearableSignals ?? []).map((row) => ({
        clientId: row.clientId,
        key: row.clientId,
        name: row.name,
        what: wearableWhat(row, input.t),
      })),
      input,
    ),
    profileSection(
      'routines',
      input.t('coach.triage.routines'),
      (input.data?.routines ?? []).map((row) => ({
        clientId: row.clientId,
        key: row.clientId,
        name: row.name,
        what: routineWhat(row, input.t),
      })),
      input,
      input.t('coach.triage.routinesHint'),
    ),
    profileSection(
      'nutrition',
      input.t('coach.triage.nutrition'),
      (input.data?.nutrition ?? []).map((row) => ({
        clientId: row.clientId,
        key: row.clientId,
        name: row.name,
        what: input.t('coach.triage.noNutrition'),
      })),
      input,
      input.t('coach.triage.nutritionHint'),
    ),
  ];
}

function profileSection(
  id: TriageCategoryId,
  title: string,
  rows: Array<{ clientId: string; key: string; name: string; what: string }>,
  input: { go: (route: ShellRoute) => void; language: string; t: Translate },
  hint?: string,
): SectionData {
  return {
    hint,
    id,
    items: rows.map((row) => ({
      card: buildTriageCard({ kind: 'mood', name: row.name, what: row.what }, input.t, input.language),
      key: row.key,
      onAction: () => openClient(row.clientId, input.go),
      onOpen: () => openClient(row.clientId, input.go),
    })),
    title,
    tone: id === 'reports' ? 'primary' : 'warning',
  };
}

function routineWhat(row: Triage['routines'][number], t: Translate): string {
  if (row.kind === 'noRoutine') return t('coach.triage.noRoutine');
  if (row.kind === 'noCalendar') return t('coach.triage.noCalendar');
  return t('coach.triage.daysLeft', { count: row.daysLeft ?? 0 });
}

function moodWhat(row: Triage['mood'][number], t: Translate): string {
  const values: Record<string, number | null> = {
    motivation: row.motivation,
    pain: row.pain,
    recovery: row.recovery,
    sleep: row.sleep,
  };
  return row.fields.map((field) => `${t(`coach.triage.field.${field}`)} ${values[field] ?? '-'}/5`).join(' · ');
}

function wearableWhat(row: { hrvMs: number | null; sleepMinutes: number | null }, t: Translate): string {
  const parts: string[] = [];
  if (row.sleepMinutes !== null) parts.push(t('coach.triage.sleep', { hours: (row.sleepMinutes / 60).toFixed(1) }));
  if (row.hrvMs !== null) parts.push(t('coach.triage.hrv', { value: Math.round(row.hrvMs) }));
  return parts.join(' · ');
}

function openClient(clientId: string, onRouteChange: (route: ShellRoute) => void): void {
  window.history.pushState({}, '', `/coach/clients/${clientId}`);
  onRouteChange('coach.clients');
}

function Section(
  props: SectionData & {
    closingId: null | string;
    collapsed: boolean;
    completing: boolean;
    count: number;
    onCancelClose: () => void;
    onConfirmClose: (incidentId: string) => void;
    onToggle: () => void;
    t: Translate;
  },
): React.JSX.Element {
  const [expanded, setExpanded] = React.useState(false);
  const visible = expanded ? props.items : props.items.slice(0, MAX_ROWS);
  const hidden = props.items.length - MAX_ROWS;
  const EyeIcon = props.collapsed ? EyeOff : Eye;
  return (
    <View style={[styles.card, props.collapsed && styles.cardFolded]}>
      <View style={styles.cardHeader}>
        <Text style={[styles.heading, props.collapsed && styles.muted]}>{props.title}</Text>
        <Badge label={String(props.count)} tone={props.collapsed || props.count === 0 ? 'neutral' : props.tone} />
        <Pressable
          accessibilityLabel={props.t(props.collapsed ? 'coach.triage.show' : 'coach.triage.fold', { title: props.title })}
          accessibilityRole="button"
          onPress={props.onToggle}
          style={styles.eye}
        >
          <EyeIcon color={colors.textMuted} size={16} />
        </Pressable>
      </View>
      {props.collapsed ? (
        <Text style={styles.hint}>{props.t('coach.triage.folded')}</Text>
      ) : (
        <>
          {props.hint ? <Text style={styles.hint}>{props.hint}</Text> : null}
          {props.items.length === 0 ? (
            <View style={styles.emptyRow}>
              <Text style={styles.emptyMark}>{'✓'}</Text>
              <Text style={styles.muted}>{props.t('coach.triage.empty')}</Text>
            </View>
          ) : (
            visible.map((item) => (
              <CoachTriageCard
                card={item.card}
                confirming={Boolean(item.incidentId && item.incidentId === props.closingId)}
                disabled={props.completing}
                key={item.key}
                onAction={item.onAction}
                onCancelClose={props.onCancelClose}
                onConfirmClose={() => item.incidentId && props.onConfirmClose(item.incidentId)}
                onOpen={item.onOpen}
              />
            ))
          )}
          {hidden > 0 ? (
            <Pressable accessibilityRole="button" onPress={() => setExpanded((value) => !value)}>
              <Text style={styles.toggle}>
                {props.t(expanded ? 'coach.triage.less' : 'coach.triage.more', { count: hidden })}
              </Text>
            </Pressable>
          ) : null}
        </>
      )}
    </View>
  );
}
