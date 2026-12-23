import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { ClientCardRow, EmptyState, Select, TextField, useBreakpoint, type ClientCardItem } from '@trainerpro/ui';
import { QueryResult } from '../../../components/AsyncStatus';
import { EmptyIllustration } from '../../../components/EmptyIllustrations';
import type { ClientView } from '../../../data/hooks/useClientsQuery';
import { clientStatusDot, clientStatusSummary } from '../client-card-items';
import { clientCardStatus, clientLastSessionLabel, clientNextActionLabel } from '../client-card-summary';
import { formatMetricDecimal } from '../client-profile-format';
import type { ClientSort } from '../clients-sort';
import type { Translate } from './bulk/BulkActionFields';
import { BulkSelectionBar, BulkSelectionOverlay, BulkSelectionToolbar, useBulkSelection } from './bulk/useBulkSelection';
import { styles } from './ClientsDirectoryPanel.styles';

type Props = {
  clients: ClientView[];
  clientsError: unknown;
  clientsLoading: boolean;
  objectiveFilter: string;
  objectiveOptions?: Array<{ label: string; value: string }>;
  onObjectiveFilterChange: (nextValue: string) => void;
  onCreateClient?: () => void;
  onOrderChange: (order: ClientSort) => void;
  onRetry: () => void;
  onSearchValueChange: (nextValue: string) => void;
  onSelectClient: (clientId: string) => void;
  order: ClientSort;
  searchValue: string;
  selectedClientId: string;
  t: (key: string, options?: Record<string, number | string>) => string;
};

export function ClientsDirectoryPanel(props: Props): React.JSX.Element {
  const vm = useDirectoryModel(props);
  const selection = useBulkSelection(props.clients);
  const hasActiveFilter = props.searchValue.trim().length > 0 || props.objectiveFilter !== 'ALL';
  const isEmpty = !props.clientsLoading && !props.clientsError && !hasActiveFilter && vm.cardItems.length === 0;
  const bulkT = props.t as Translate;
  const showBulk = !props.clientsLoading && !props.clientsError && vm.cardItems.length > 0;
  return (
    <View>
      {showBulk ? <BulkSelectionToolbar selection={selection} t={bulkT} /> : null}
      {showBulk ? <BulkSelectionBar selection={selection} t={bulkT} /> : null}
      <DirectoryHeader
        order={vm.order}
        onOrderChange={vm.setOrder}
        objectiveFilter={vm.objectiveFilter}
        objectives={vm.objectives}
        onObjectiveFilterChange={vm.setObjectiveFilter}
        onSearchValueChange={vm.setSearchValue}
        searchValue={vm.searchValue}
        t={props.t}
      />
      {isEmpty ? (
        <EmptyState
          actionLabel={props.onCreateClient ? props.t('coach.clients.emptyAction') : undefined}
          icon={<EmptyIllustration kind={'clients'} />}
          message={props.t('coach.clients.emptyHint')}
          onAction={props.onCreateClient}
          title={props.t('coach.clients.empty')}
        />
      ) : (
        <QueryResult
          emptyIllustration={'clients'}
          emptyTitle={props.t('coach.clients.empty')}
          error={props.clientsError}
          hasActiveFilter={hasActiveFilter}
          isError={Boolean(props.clientsError)}
          isLoading={props.clientsLoading}
          itemCount={vm.cardItems.length}
          onRetry={props.onRetry}
          onClearFilters={() => {
            props.onSearchValueChange('');
            props.onObjectiveFilterChange('ALL');
          }}
          skeleton={'cards'}
        >
          <ClientCardRow
            items={vm.cardItems}
            onItemPress={props.onSelectClient}
            onToggleSelect={selection.toggle}
            selectedId={props.selectedClientId}
            selectedIds={selection.selectedIds}
            selectionMode={selection.active}
          />
          <BulkSelectionOverlay selection={selection} t={bulkT} />
        </QueryResult>
      )}
    </View>
  );
}

function useDirectoryModel(props: Props) {
  const { i18n } = useTranslation();
  const language = i18n.language || 'es';
  const objectives = props.objectiveOptions ?? readObjectiveOptions(props.clients, props.t);
  const cardItems = useMemo(
    () => props.clients.map((client) => toClientCardItem(client, props.t, language)),
    [props.clients, props.t, language],
  );
  return {
    order: props.order,
    setOrder: props.onOrderChange,
    emptyLabel: props.t('coach.clients.empty'),
    cardItems,
    objectiveFilter: props.objectiveFilter,
    objectives,
    searchValue: props.searchValue,
    setObjectiveFilter: props.onObjectiveFilterChange,
    setSearchValue: props.onSearchValueChange,
  };
}

function DirectoryHeader(props: {
  order: ClientSort;
  onOrderChange: (order: ClientSort) => void;
  objectiveFilter: string;
  objectives: Array<{ label: string; value: string }>;
  onObjectiveFilterChange: (nextValue: string) => void;
  onSearchValueChange: (nextValue: string) => void;
  searchValue: string;
  t: (key: string) => string;
}): React.JSX.Element {
  const stacked = useBreakpoint() === 'sm';
  return (
    <View style={styles.headerRow}>
      <View style={[styles.filtersRow, stacked && styles.filtersRowStacked]}>
        <SearchInput onChangeText={props.onSearchValueChange} stacked={stacked} t={props.t} value={props.searchValue} />
        <Select
          label={props.t('coach.clients.filters.sort')}
          containerStyle={stacked ? [styles.sortFilter, styles.stackedField] : styles.sortFilter}
          value={props.order}
          onChange={(value) => props.onOrderChange(value as ClientSort)}
          options={[
            { value: 'name', label: props.t('coach.clients.filters.sortName') },
            { value: 'activity', label: props.t('coach.clients.filters.sortActivity') },
          ]}
        />
        <ObjectiveSelect
          stacked={stacked}
          label={props.t('coach.clients.filters.objective')}
          objectiveFilter={props.objectiveFilter}
          objectives={props.objectives}
          onChange={props.onObjectiveFilterChange}
        />
      </View>
    </View>
  );
}

function SearchInput(props: {
  stacked: boolean;
  onChangeText: (nextValue: string) => void;
  t: (key: string) => string;
  value: string;
}): React.JSX.Element {
  return (
    <TextField
      containerStyle={props.stacked ? [styles.searchInput, styles.stackedField] : styles.searchInput}
      onChangeText={props.onChangeText}
      label={props.t('coach.clients.filters.search')}
      placeholder={props.t('coach.clients.filters.searchPlaceholder')}
      value={props.value}
    />
  );
}

function ObjectiveSelect(props: {
  label: string;
  stacked: boolean;
  objectiveFilter: string;
  objectives: Array<{ label: string; value: string }>;
  onChange: (nextValue: string) => void;
}): React.JSX.Element {
  return (
    <Select
      label={props.label}
      containerStyle={props.stacked ? [styles.objectiveFilter, styles.stackedField] : styles.objectiveFilter}
      onChange={props.onChange}
      options={props.objectives}
      value={props.objectiveFilter}
    />
  );
}

function visibleStatus(client: ClientView): ClientView['status'] {
  const status = clientCardStatus(client);
  return status?.level === 'none' ? undefined : status;
}

function toClientCardItem(client: ClientView, t: Props['t'], language: string): ClientCardItem {
  return {
    id: client.id,
    title: `${client.firstName} ${client.lastName}`.trim(),
    subtitle: readWeightLabel(client.weightKg, t, language),
    detail: clientLastSessionLabel(client, t, language),
    avatarUrl: client.avatarUrl,
    objective: readObjective(client, t),
    statusDot: clientStatusDot({ status: visibleStatus(client) }, t),
    statusSummary: clientStatusSummary({ status: visibleStatus(client) }, t),
    statusTone: 'neutral',
    statusLabel: clientNextActionLabel(client, t),
  };
}

function readWeightLabel(weightKg: null | number, t: (key: string) => string, language: string): string {
  if (weightKg === null) {
    return t('coach.clients.card.weightEmpty');
  }
  return `${formatMetricDecimal(weightKg, language)} kg`;
}

function readObjective(client: ClientView, t: (key: string) => string): string {
  const objective = (client.objective ?? '').trim();
  if (objective.length > 0) {
    return objective;
  }
  return t('coach.clients.card.objectiveEmpty');
}

function readObjectiveOptions(clients: ClientView[], t: (key: string) => string) {
  const labels = Array.from(
    new Set(clients.map((item) => (item.objective ?? '').trim()).filter((value) => value.length > 0)),
  ).sort((left, right) => left.localeCompare(right, 'es'));

  const options = labels.map((label) => ({ label, value: label }));
  return [{ label: t('coach.clients.filters.allObjectives'), value: 'ALL' }, ...options];
}
