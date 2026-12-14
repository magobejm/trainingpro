import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge, Button, colors, fontSize, radius, space, type BadgeTone } from '@trainerpro/ui';
import { NO_WORKOUT_DAYS, RISK_ADHERENCE } from '@trainerpro/shared';
import { AsyncStatus, LoadingState } from '../../components/AsyncStatus';
import { classifyQueryStatus } from '../../data/classify-query-status';
import { useCoachTriage } from '../../data/hooks/useCoachTriage';
import { useCompleteClientFollowup } from '../../data/hooks/useClientFollowups';
import { useFormatDate } from '../../i18n/useFormatDate';
import { OnboardingCard } from '../../components/OnboardingGuide';
import { openTriageChat, openTriageIncident } from './coach-triage-navigation';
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
  detail?: string;
  key: string;
  name: string;
  onPress: () => void;
  tone?: BadgeTone;
  onComplete?: () => void;
  completing?: boolean;
};
type SectionData = { hint?: string; id: TriageCategoryId; items: Item[]; title: string; tone: BadgeTone };

const MAX_ROWS = 6;

export function CoachTriageScreen(props: { onRouteChange: (route: ShellRoute) => void }): React.JSX.Element {
  const { i18n, t } = useTranslation();
  const { collapse, query } = useCoachTriage();
  const complete = useCompleteClientFollowup();
  const formatDate = useFormatDate();
  const [tab, setTab] = React.useState<TriageTabId>('chat');
  const collapsed = query.data?.collapsed ?? [];
  const sections = [
    {
      id: 'followups' as const,
      title: t('followups.title'),
      tone: 'warning' as const,
      items: (query.data?.followups ?? []).map((row) => ({
        key: row.id,
        name: row.name,
        detail: `${formatDate(`${row.dueDate}T12:00:00`)} · ${row.note}`,
        onPress: () => openClient(row.clientId, props.onRouteChange),
        onComplete: () => complete.mutate({ clientId: row.clientId, id: row.id }),
        completing: complete.isPending,
      })),
    },
    ...buildSections(query.data, t, i18n.language, props.onRouteChange),
    ...buildPlanSections(query.data, t, props.onRouteChange),
  ];
  const categories = TRIAGE_TABS.find((entry) => entry.id === tab)?.categories ?? [];
  const toggle = (id: TriageCategoryId) =>
    collapse.mutate(collapsed.includes(id) ? collapsed.filter((value) => value !== id) : [...collapsed, id]);
  const failureStatus = classifyQueryStatus({ error: query.error, isError: true, isLoading: false, itemCount: 0 });
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{t('coach.triage.title')}</Text>
          {query.data ? (
            <Badge label={t('coach.triage.pending', { count: totalOpenCount(query.data, collapsed) })} tone="danger" />
          ) : null}
        </View>
        <Text style={styles.subtitle}>{t('coach.triage.subtitle')}</Text>
      </View>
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
          <View accessibilityRole="tablist" style={styles.tabs}>
            {TRIAGE_TABS.map((entry) => (
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: entry.id === tab }}
                key={entry.id}
                onPress={() => setTab(entry.id)}
                style={[styles.tab, entry.id === tab && styles.tabOn]}
              >
                <Text style={[styles.tabText, entry.id === tab && styles.tabTextOn]}>
                  {t(`coach.triage.tab.${entry.id}`)}
                </Text>
                <Badge label={String(openCount(query.data, entry.categories, collapsed))} tone="neutral" />
              </Pressable>
            ))}
          </View>
          <OnboardingCard />
          <View style={styles.grid}>
            {categories.map((id) => {
              const section = sections.find((entry) => entry.id === id);
              return section ? (
                <Section
                  {...section}
                  collapsed={collapsed.includes(id)}
                  count={categoryCount(query.data, id)}
                  key={id}
                  onToggle={() => toggle(id)}
                  t={t}
                />
              ) : null;
            })}
          </View>
        </>
      )}
    </ScrollView>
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

function buildSections(
  data: Triage | undefined,
  t: Translate,
  language: string,
  go: (route: ShellRoute) => void,
): SectionData[] {
  return [
    {
      id: 'chat',
      items: (data?.chat ?? []).map((row) => ({
        detail: `${t('coach.triage.chatSince', { date: formatSince(row.since, language) })} · ${ageLabel(row.since, t)}`,
        key: row.clientId,
        name: row.name,
        onPress: () => openTriageChat(row.clientId, go),
        tone: 'warning',
      })),
      hint: t('coach.triage.chatHint'),
      title: t('coach.triage.chat'),
      tone: 'danger',
    },
    {
      id: 'incidents',
      items: (data?.incidents ?? []).map((row) => ({
        detail: incidentDetail(row, t),
        key: row.id,
        name: row.name,
        onPress: () => openTriageIncident(row.clientId, row.id, go),
        tone: severityTone(row.severity),
      })),
      title: t('coach.triage.incidents'),
      tone: 'warning',
    },
    {
      id: 'calls',
      items: (data?.calls ?? []).map((row) => ({
        detail: row.time,
        key: row.id,
        name: row.name,
        onPress: () => go('coach.calendar'),
      })),
      title: t('coach.triage.calls'),
      tone: 'success',
    },
  ];
}

function buildPlanSections(data: Triage | undefined, t: Translate, go: (route: ShellRoute) => void): SectionData[] {
  const client = (clientId: string) => () => openClient(clientId, go);
  return [
    {
      id: 'mood',
      items: (data?.mood ?? []).map((row) => ({
        detail: moodDetail(row, t),
        key: row.clientId,
        name: row.name,
        onPress: client(row.clientId),
      })),
      hint: t('coach.triage.moodHint'),
      title: t('coach.triage.mood'),
      tone: 'warning',
    },
    {
      id: 'adherence',
      items: (data?.adherence ?? []).map((row) => ({
        detail: adherenceDetail(row, t),
        key: row.clientId,
        name: row.name,
        onPress: client(row.clientId),
      })),
      hint: t('coach.triage.adherenceHint', { days: NO_WORKOUT_DAYS, percent: Math.round(RISK_ADHERENCE * 100) }),
      title: t('coach.triage.adherenceTitle'),
      tone: 'danger',
    },
    {
      id: 'reports',
      items: (data?.reports ?? []).map((row) => ({
        detail: row.weekStart,
        key: row.id,
        name: row.name,
        onPress: client(row.clientId),
      })),
      title: t('coach.triage.reports'),
      tone: 'primary',
    },
    {
      id: 'wearables',
      items: (data?.wearableSignals ?? []).map((row) => ({
        detail: wearableDetail(row, t),
        key: row.clientId,
        name: row.name,
        onPress: client(row.clientId),
      })),
      title: t('coach.triage.wearables'),
      tone: 'warning',
    },
    {
      id: 'routines',
      items: (data?.routines ?? []).map((row) => ({
        detail: routineLabel(row, t),
        key: row.clientId,
        name: row.name,
        onPress: client(row.clientId),
        tone: row.kind === 'noRoutine' ? 'danger' : row.kind === 'noCalendar' ? 'warning' : 'info',
      })),
      hint: t('coach.triage.routinesHint'),
      title: t('coach.triage.routines'),
      tone: 'warning',
    },
    {
      id: 'nutrition',
      items: (data?.nutrition ?? []).map((row) => ({
        detail: t('coach.triage.noNutrition'),
        key: row.clientId,
        name: row.name,
        onPress: client(row.clientId),
        tone: 'warning',
      })),
      hint: t('coach.triage.nutritionHint'),
      title: t('coach.triage.nutrition'),
      tone: 'warning',
    },
  ];
}

function formatSince(iso: string, language: string): string {
  return new Date(iso).toLocaleString(language, { day: 'numeric', hour: '2-digit', minute: '2-digit', month: 'short' });
}

function routineLabel(row: Triage['routines'][number], t: Translate): string {
  if (row.kind === 'noRoutine') return t('coach.triage.noRoutine');
  if (row.kind === 'noCalendar') return t('coach.triage.noCalendar');
  return t('coach.triage.daysLeft', { count: row.daysLeft ?? 0 });
}

function adherenceDetail(row: Triage['adherence'][number], t: Translate): string {
  const parts: string[] = [];
  if (row.weekAdherence != null && row.weekAdherence < RISK_ADHERENCE) {
    parts.push(t('coach.triage.adherence', { value: Math.round(row.weekAdherence * 100) }));
  }
  if (row.daysWithoutWorkout != null && row.daysWithoutWorkout >= NO_WORKOUT_DAYS) {
    parts.push(t('coach.triage.noWorkout', { days: row.daysWithoutWorkout }));
  }
  return parts.join(' · ');
}

function moodDetail(row: Triage['mood'][number], t: Translate): string {
  const values: Record<string, number | null> = {
    motivation: row.motivation,
    pain: row.pain,
    recovery: row.recovery,
    sleep: row.sleep,
  };
  return row.fields.map((field) => `${t(`coach.triage.field.${field}`)} ${values[field] ?? '-'}/5`).join(' · ');
}

function wearableDetail(row: { hrvMs: number | null; sleepMinutes: number | null }, t: Translate): string {
  const parts: string[] = [];
  if (row.sleepMinutes !== null) parts.push(t('coach.triage.sleep', { hours: (row.sleepMinutes / 60).toFixed(1) }));
  if (row.hrvMs !== null) parts.push(t('coach.triage.hrv', { value: Math.round(row.hrvMs) }));
  return parts.join(' · ');
}

export function ageLabel(iso: string, t: Translate, now = new Date()): string {
  const days = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000));
  return days === 0 ? t('coach.triage.ageToday') : t('coach.triage.ageDays', { count: days });
}

function incidentDetail(row: Triage['incidents'][number], t: Translate): string {
  const severity = t(`coach.clientFeedback.severity.${row.severity}`);
  return row.createdAt ? `${severity} · ${ageLabel(row.createdAt, t)}` : severity;
}

function severityTone(severity: string): BadgeTone {
  const value = severity.toLowerCase();
  return value.includes('crit') || value.includes('high') || value.includes('alta') ? 'danger' : 'warning';
}

function openClient(clientId: string, onRouteChange: (route: ShellRoute) => void): void {
  window.history.pushState({}, '', `/coach/clients/${clientId}`);
  onRouteChange('coach.clients');
}

function Section(
  props: SectionData & { collapsed: boolean; count: number; onToggle: () => void; t: Translate },
): React.JSX.Element {
  const [expanded, setExpanded] = React.useState(false);
  const visible = expanded ? props.items : props.items.slice(0, MAX_ROWS);
  const hidden = props.items.length - MAX_ROWS;
  const toggleKey = expanded ? 'coach.triage.less' : 'coach.triage.more';
  const EyeIcon = props.collapsed ? EyeOff : Eye;
  const eyeLabel = props.t(props.collapsed ? 'coach.triage.show' : 'coach.triage.fold', { title: props.title });
  return (
    <View style={[styles.card, props.collapsed && styles.cardFolded]}>
      <View style={styles.cardHeader}>
        <Text style={[styles.heading, props.collapsed && styles.muted]}>{props.title}</Text>
        <Badge label={String(props.count)} tone={props.collapsed || props.count === 0 ? 'neutral' : props.tone} />
        <Pressable accessibilityLabel={eyeLabel} accessibilityRole="button" onPress={props.onToggle} style={styles.eye}>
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
            visible.map((item) => <Row item={item} key={item.key} />)
          )}
          {hidden > 0 ? (
            <Pressable accessibilityRole="button" onPress={() => setExpanded((value) => !value)}>
              <Text style={styles.toggle}>{props.t(toggleKey, { count: hidden })}</Text>
            </Pressable>
          ) : null}
        </>
      )}
    </View>
  );
}

function Row(props: { item: Item }): React.JSX.Element {
  const { item } = props;
  if (item.onComplete)
    return (
      <View style={styles.row}>
        <Pressable accessibilityRole="button" onPress={item.onPress} style={styles.rowText}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.detail}>{item.detail}</Text>
        </Pressable>
        <CompleteFollowupButton item={item} />
      </View>
    );
  return (
    <Pressable accessibilityRole="button" onPress={item.onPress} style={styles.row}>
      <View style={styles.rowText}>
        <Text numberOfLines={1} style={styles.name}>
          {item.name}
        </Text>
        {item.detail && !item.tone ? <Text style={styles.detail}>{item.detail}</Text> : null}
      </View>
      {item.detail && item.tone ? <Badge label={item.detail} tone={item.tone} /> : null}
      <Text style={styles.chevron}>{'›'}</Text>
    </Pressable>
  );
}

function CompleteFollowupButton({ item }: { item: Item }) {
  const { t } = useTranslation();
  return (
    <Button
      variant="secondary"
      label={t('followups.complete')}
      accessibilityLabel={`${t('followups.complete')}: ${item.name}, ${item.detail}`}
      disabled={item.completing}
      onPress={item.onComplete!}
    />
  );
}

const styles = {
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexBasis: 320,
    flexGrow: 1,
    gap: space.xs,
    padding: space.lg,
  },
  cardFolded: { backgroundColor: colors.surfaceMuted, borderStyle: 'dashed' },
  cardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.sm,
    marginBottom: space.xs,
  },
  chevron: { color: colors.textMuted, fontSize: fontSize.lg },
  detail: { color: colors.textMuted, fontSize: fontSize.xs },
  emptyMark: { color: colors.success, fontSize: fontSize.md, fontWeight: '700' },
  emptyRow: { alignItems: 'center', flexDirection: 'row', gap: space.sm, paddingVertical: space.sm },
  error: { color: colors.danger, fontSize: fontSize.sm, marginTop: space.md },
  errorBanner: {
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    justifyContent: 'space-between',
    marginBottom: space.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  errorBannerText: { color: colors.danger, flex: 1, fontSize: fontSize.sm, fontWeight: '600' },
  eye: { alignItems: 'center', borderRadius: radius.md, height: 28, justifyContent: 'center', width: 28 },
  grid: { alignItems: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  header: { gap: space.xs, marginBottom: space.md },
  heading: { color: colors.text, flex: 1, fontSize: fontSize.md, fontWeight: '700' },
  hint: { color: colors.textMuted, fontSize: fontSize.xs, marginBottom: space.xs },
  muted: { color: colors.textMuted, fontSize: fontSize.sm },
  name: { color: colors.text, fontSize: fontSize.sm, fontWeight: '600' },
  page: { padding: space.lg },
  row: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  rowText: { flex: 1, gap: 2 },
  subtitle: { color: colors.textMuted, fontSize: fontSize.sm },
  tab: {
    alignItems: 'center',
    borderBottomColor: 'transparent',
    borderBottomWidth: 2,
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  tabOn: { borderBottomColor: colors.primary },
  tabText: { color: colors.textMuted, fontSize: fontSize.sm },
  tabTextOn: { color: colors.primary, fontWeight: '700' },
  tabs: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: space.md,
  },
  title: { color: colors.text, fontSize: fontSize.xl, fontWeight: '700' },
  titleRow: { alignItems: 'center', flexDirection: 'row', gap: space.sm },
  toggle: { color: colors.primary, fontSize: fontSize.sm, fontWeight: '600', paddingVertical: space.xs },
} as const;
