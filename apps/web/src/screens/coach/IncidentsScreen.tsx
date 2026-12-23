import { QueryResult } from '../../components/AsyncStatus';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useFormatDate } from '../../i18n/useFormatDate';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import '../../i18n';
import { useClientsQuery } from '../../data/hooks/useClientsQuery';
import { Breadcrumbs } from '../../layout/Breadcrumbs';
import { buildClientCrumbs } from '../../layout/crumbs';
import { useMenuEpoch } from '../../layout/menu-client-context';
import {
  useAdjustmentDraftMutation,
  useIncidentsQuery,
  useRespondIncidentMutation,
  useReviewIncidentMutation,
  useTagIncidentMutation,
} from '../../data/hooks/useIncidents';
import { LIST_KEYS } from '../../layout/list-context';
import { useListContext, useRouteClient } from '../../layout/useListContext';
import { SegmentedControl, colors, fontSize, space, useBreakpoint } from '@trainerpro/ui';
import { IncidentCard } from './IncidentCard';
import { IncidentClientPanel } from './IncidentClientPanel';
import { styles as clientStyles } from './clients-screen.styles';

import { prioritizeIncident, reviveIncidentSelection, type IncidentSelection } from './incident-selection';

export function IncidentsScreen(): React.JSX.Element {
  const vm = useIncidentsViewModel();
  return <IncidentsView {...vm} />;
}

function useIncidentsViewModel() {
  const { t } = useTranslation();
  const clientsQuery = useClientsQuery();
  const [client, setClient] = useListContext<IncidentSelection>(
    LIST_KEYS.incidents,
    { clientId: '', fromProfile: false },
    reviveIncidentSelection,
  );
  const clientId = client.clientId;
  const setClientId = (nextId: string) =>
    setClient((prev) => ({ clientId: nextId, fromProfile: nextId === prev.clientId && prev.fromProfile }));
  useLeaveProfileOrigin(setClient);
  useRouteClient(clientId);
  const incidentsQuery = useIncidentsQuery({ clientId: clientId || undefined });
  const openQuery = useIncidentsQuery({ status: 'OPEN' });
  const [filter, setFilter] = useState('open');
  const actions = useIncidentActions();
  const clients = clientsQuery.data ?? [];
  const clientRows = useMemo(() => {
    const withOpen = new Set((openQuery.data ?? []).map((item) => item.clientId));
    return clients.map((item) => ({
      avatarUrl: item.avatarUrl ?? null,
      hasOpen: withOpen.has(item.id),
      id: item.id,
      name: `${item.firstName} ${item.lastName}`.trim(),
    }));
  }, [clients, openQuery.data]);
  const clientNames = useMemo(() => new Map(clientRows.map((item) => [item.id, item.name])), [clientRows]);
  const incidentId = client.incidentId ?? '';
  const incidents = (incidentsQuery.data ?? []).filter(
    (item) => filter === 'all' || item.status === 'OPEN' || item.id === incidentId,
  );
  return {
    clientId,
    incidentId,
    clientRows,
    filter,
    setFilter,
    clientName: clientNames.get(clientId) ?? '',
    clientNames,
    fromProfile: client.fromProfile && clientId.length > 0,
    incidents,
    error: incidentsQuery.error,
    isError: incidentsQuery.isError,
    onRetry: () => void incidentsQuery.refetch(),
    isLoading: incidentsQuery.isLoading,
    ...buildActions(actions),
    pending: readPendingIds(actions),
    setClientId,
    t,
  };
}

function readPendingIds(actions: ReturnType<typeof useIncidentActions>) {
  return {
    draft: actions.draftMutation.isPending ? actions.draftMutation.variables?.id : undefined,
    reply: actions.respondMutation.isPending ? actions.respondMutation.variables?.id : undefined,
    review: actions.reviewMutation.isPending ? actions.reviewMutation.variables?.id : undefined,
    tag: actions.tagMutation.isPending ? actions.tagMutation.variables?.id : undefined,
  };
}

function useIncidentActions() {
  const reviewMutation = useReviewIncidentMutation();
  const respondMutation = useRespondIncidentMutation();
  const tagMutation = useTagIncidentMutation();
  const draftMutation = useAdjustmentDraftMutation();
  return { draftMutation, respondMutation, reviewMutation, tagMutation };
}

function buildActions(actions: ReturnType<typeof useIncidentActions>) {
  return {
    onCreateDraft: (id: string, draft: string) => actions.draftMutation.mutate({ id, payload: { draft } }),
    onReply: (id: string, response: string) => actions.respondMutation.mutate({ id, payload: { response } }),
    onReview: (id: string) => actions.reviewMutation.mutate({ id }),
    onTag: (id: string, tag: string) => actions.tagMutation.mutate({ id, payload: { tag } }),
  };
}

type ViewModel = ReturnType<typeof useIncidentsViewModel>;

function useLeaveProfileOrigin(setClient: React.Dispatch<React.SetStateAction<IncidentSelection>>): void {
  const epoch = useMenuEpoch();
  const seen = useRef(epoch);
  useEffect(() => {
    if (seen.current === epoch) return;
    seen.current = epoch;
    setClient((prev) => ({ ...prev, fromProfile: false, incidentId: '' }));
  }, [epoch, setClient]);
}

function IncidentsView(props: ViewModel) {
  const stacked = useBreakpoint() === 'sm';
  return (
    <ScrollView contentContainerStyle={styles.page}>
      {props.fromProfile ? <IncidentOriginBar clientId={props.clientId} clientName={props.clientName} t={props.t} /> : null}
      <Text style={styles.title}>{props.t('coach.incidents.title')}</Text>
      <Text style={styles.subtitle}>{props.t('coach.incidents.subtitle')}</Text>
      <View style={[styles.workspace, stacked ? null : styles.workspaceWide]}>
        <View style={stacked ? styles.fullPane : styles.sidePane}>
          <IncidentClientPanel
            allLabel={props.t('coach.incidents.allClients')}
            onSelect={props.setClientId}
            openLabel={props.t('coach.incidents.hasOpen')}
            rows={props.clientRows}
            selectedId={props.clientId}
            stacked={stacked}
          />
        </View>
        <View style={stacked ? styles.fullPane : styles.mainPane}>
          <SegmentedControl
            onChange={props.setFilter}
            options={[
              { label: props.t('coach.incidents.filterOpen'), value: 'open' },
              { label: props.t('coach.incidents.filterAll'), value: 'all' },
            ]}
            value={props.filter}
          />
          <IncidentList {...props} />
        </View>
      </View>
    </ScrollView>
  );
}

function IncidentOriginBar(props: { clientId: string; clientName: string; t: ViewModel['t'] }): React.JSX.Element {
  const crumbs = buildClientCrumbs({
    clientId: props.clientId,
    clientName: props.clientName,
    mode: 'incidents',
    t: props.t,
  });
  return (
    <View style={clientStyles.breadcrumbCard}>
      <Breadcrumbs accessibilityLabel={props.t('app.breadcrumb')} crumbs={crumbs} />
    </View>
  );
}

function IncidentList(props: ViewModel) {
  const format = useFormatDate();
  return (
    <QueryResult
      emptyTitle={props.t(props.filter === 'open' ? 'coach.incidents.emptyOpen' : 'coach.incidents.empty')}
      skeleton={'rows'}
      error={props.error}
      isError={props.isError}
      isLoading={props.isLoading}
      itemCount={props.incidents.length}
      onRetry={props.onRetry}
    >
      <View {...{ dataSet: { 'density-list': 'true' } }} style={styles.stack}>
        {prioritizeIncident(props.incidents, props.incidentId).map((incident) => (
          <IncidentCard
            actions={props}
            clientName={props.clientNames.get(incident.clientId) ?? ''}
            defaultOpen={incident.id === props.incidentId}
            format={format}
            incident={incident}
            key={incident.id}
            t={props.t}
          />
        ))}
      </View>
    </QueryResult>
  );
}

const styles = StyleSheet.create({
  fullPane: {
    gap: space.md,
    width: '100%',
  },
  mainPane: {
    flex: 1,
    gap: space.md,
    minWidth: 0,
  },
  page: {
    backgroundColor: colors.background,
    gap: space.md,
    minHeight: '100%',
    padding: space.xl,
  },
  sidePane: {
    flexShrink: 0,
    width: 280,
  },
  stack: {
    gap: space.md,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.xxl,
    fontWeight: '800',
  },
  workspace: {
    gap: space.md,
    width: '100%',
  },
  workspaceWide: {
    alignItems: 'flex-start',
    flexDirection: 'row',
  },
});
