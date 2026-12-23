import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Badge, Button, colors } from '@trainerpro/ui';
import { triageStyles as styles } from './CoachTriageScreen.styles';
import { AsyncStatus, LoadingState } from '../../components/AsyncStatus';
import { classifyQueryStatus } from '../../data/classify-query-status';
import { useCompleteClientFollowup } from '../../data/hooks/useClientFollowups';
import { useReviewIncidentMutation } from '../../data/hooks/useIncidents';
import { OnboardingCard } from '../../components/OnboardingGuide';
import { CoachTriageCard } from './CoachTriageCard';
import { SessionDetailModal } from './progress/SessionDetailModal';
import { ageLabel } from './coach-triage-card';
import { buildAllSections, type SectionData, type Translate } from './coach-triage.build';
import type { ShellRoute } from '../../layout/usePersistentShellRoute';
import {
  categoryCount,
  openCount,
  TRIAGE_TABS,
  todayOpenCount,
  totalOpenCount,
  type Triage,
  type TriageCategoryId,
  type TriageTabId,
} from './coach-triage.sections';
import { useCoachTriage, type SnoozeRequest } from '../../data/hooks/useCoachTriage';

const MAX_ROWS = 6;

export { ageLabel };

export function CoachTriageScreen(props: { onRouteChange: (route: ShellRoute) => void }): React.JSX.Element {
  const { i18n, t } = useTranslation();
  const { collapse, query, snooze, undoSnooze } = useCoachTriage();
  const [lastSnooze, setLastSnooze] = React.useState<SnoozeRequest | null>(null);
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
      {lastSnooze ? (
        <SnoozeUndo
          onUndo={() => {
            undoSnooze.mutate(lastSnooze);
            setLastSnooze(null);
          }}
          t={t}
        />
      ) : null}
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
                  onSnooze={(request) => {
                    snooze.mutate(request);
                    setLastSnooze(request);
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
            label={props.t('coach.triage.pendingToday', { count: todayOpenCount(props.data, props.collapsed) })}
            tone="danger"
          />
        ) : null}
        {props.data && categoryCount(props.data, 'overdue') > 0 ? (
          <Badge
            label={props.t('coach.triage.pendingOverdue', { count: categoryCount(props.data, 'overdue') })}
            tone="warning"
          />
        ) : null}
      </View>
      <Text style={styles.subtitle}>{props.t('coach.triage.subtitle')}</Text>
      {props.data ? (
        <Text style={styles.subtitle}>
          {props.t('coach.triage.pending', { count: totalOpenCount(props.data, props.collapsed) })}
        </Text>
      ) : null}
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

function SnoozeUndo(props: { onUndo: () => void; t: Translate }): React.JSX.Element {
  return (
    <View accessibilityRole="alert" style={styles.errorBanner}>
      <Text style={styles.errorBannerText}>{props.t('coach.triage.snoozed')}</Text>
      <Button label={props.t('coach.triage.undo')} onPress={props.onUndo} size="sm" variant="secondary" />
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

function Section(
  props: SectionData & {
    closingId: null | string;
    collapsed: boolean;
    completing: boolean;
    count: number;
    onCancelClose: () => void;
    onConfirmClose: (incidentId: string) => void;
    onSnooze: (request: SnoozeRequest) => void;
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
                onSnooze={item.snooze ? () => props.onSnooze(item.snooze!) : undefined}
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
