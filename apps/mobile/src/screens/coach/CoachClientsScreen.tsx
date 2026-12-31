import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { ClientCardRow } from '@trainerpro/ui';
import type { ClientListResponse, ClientView } from '@trainerpro/shared';
import { useCoachQuery } from '../../data/hooks/useCoachData';
import { CoachNavRow } from '../../features/coach/CoachRows';
import { CoachButton, CoachField, CoachSelect, CoachStatus } from '../../features/coach/CoachUi';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useReadonlyCopy } from '../../features/coach/coach-readonly-copy';
import type { Triage } from '../../features/coach/coach-triage-model';
import { useCoachCopy } from './coach-copy';
import { clientNameHint, clientStatusDetail } from './coach-client-card';
import { filterCoachClients, type ClientOrder } from './coach-client-model';
export function createCoachClientPalette(theme: MobileTheme) {
  return {
    background: theme.bgCard,
    text: theme.textStrong,
    muted: theme.textMuted,
    border: theme.border,
    accent: theme.accentText,
    soft: theme.accentSoft,
  };
}
export function CoachClientsScreen(props: {
  onSelect: (id: string) => void;
  onCreate?: () => void;
  selecting?: boolean;
}): React.JSX.Element {
  const c = useCoachCopy();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const palette = useMemo(() => createCoachClientPalette(theme), [theme]);
  const query = useCoachQuery<ClientListResponse>('/clients');
  const r = useReadonlyCopy();
  const triage = useCoachQuery<Triage>(props.selecting ? '/coach/triage' : null);
  const unread = new Set((triage.data?.chat ?? []).map((row) => row.clientId));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState<ClientOrder>('name');
  const [objective, setObjective] = useState('');
  const [status, setStatus] = useState('');
  const rows = useMemo(
    () =>
      filterCoachClients(query.data?.items ?? [], search, 'all', order).filter(
        (item) => (!objective || item.objectiveId === objective) && (!status || (item.status?.level ?? 'none') === status),
      ),
    [query.data, search, order, objective, status],
  );
  const goals = buildGoalOptions(query.data?.items ?? []);
  return (
    <View style={styles.root}>
      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            onRefresh={() => void query.refetch()}
            refreshing={query.isRefetching}
            tintColor={theme.accentText}
          />
        }
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps={'handled'}
        ListHeaderComponent={
          <View style={styles.header}>
            {props.onCreate ? <CoachButton label={c('newClient')} onPress={props.onCreate} /> : null}
            <CoachField label={c('search')} value={search} onChange={setSearch} />
            {!props.selecting ? (
              <>
                <CoachNavRow
                  title={filtersOpen ? c('hideFilters') : c('filters')}
                  onPress={() => setFiltersOpen((open) => !open)}
                />
                {filtersOpen ? (
                  <>
                    <CoachSelect
                      label={c('sort')}
                      value={order}
                      onChange={(v) => setOrder(v as ClientOrder)}
                      options={[
                        { value: 'name', label: c('name') },
                        { value: 'activity', label: c('activity') },
                      ]}
                    />
                    <CoachSelect
                      label={c('objective')}
                      value={objective}
                      onChange={setObjective}
                      options={[{ value: '', label: c('all') }, ...goals]}
                    />
                    <CoachSelect
                      label={c('status')}
                      value={status}
                      onChange={setStatus}
                      options={['', 'green', 'amber', 'red', 'none'].map((value) => ({
                        value,
                        label: c((value || 'all') as 'all' | 'green' | 'amber' | 'red' | 'none'),
                      }))}
                    />
                  </>
                ) : null}
              </>
            ) : null}
            <CoachStatus query={query} />
          </View>
        }
        ListEmptyComponent={!query.isLoading ? <CoachStatus query={{ ...query, data: [] }} empty={true} /> : null}
        renderItem={({ item }) => (
          <ClientCardRow
            vertical
            palette={palette}
            items={[clientCardItem(item, c, query.data?.items ?? [], unread.has(item.id) ? r('unread') : undefined)]}
            onItemPress={props.onSelect}
          />
        )}
      />
    </View>
  );
}
function buildGoalOptions(items: ClientView[]) {
  return Array.from(
    new Map(
      items
        .filter((item) => Boolean(item.objectiveId && item.objective?.trim()))
        .map((item) => [item.objectiveId, item.objective.trim()]),
    ).entries(),
  ).map(([value, label]) => ({ value, label }));
}
export function clientCardItem(
  client: ClientView,
  c: ReturnType<typeof useCoachCopy>,
  peers: ClientView[] = [],
  unreadLabel?: string,
) {
  const level = client.status?.level ?? 'none';
  const reason = clientStatusDetail(client, c);
  const hint = clientNameHint(client, peers);
  const objective = client.objective?.trim() || c('noObjective');
  const subtitle = [unreadLabel ? '● ' + unreadLabel : '', reason, hint].filter(Boolean).join(' · ');
  return {
    id: client.id,
    title: [client.firstName, client.lastName].join(' '),
    subtitle,
    objective,
    avatarUrl: client.avatarUrl,
    statusLabel: c(level),
    statusTone:
      level === 'red'
        ? ('danger' as const)
        : level === 'amber'
          ? ('warning' as const)
          : level === 'green'
            ? ('success' as const)
            : ('neutral' as const),
  };
}
function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: t.bgSoft },
    content: { gap: 12, padding: 20, paddingBottom: 112 },
    header: { gap: 12 },
  });
}
