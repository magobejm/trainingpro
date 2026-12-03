import { EmptyIllustration } from '../../components/EmptyIllustrations';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, EmptyState, FilterChips, fontSize, radius, SearchBar, space } from '@trainerpro/ui';
import '../../i18n';
import { useCreateFoodMutation, useDeleteFoodMutation } from '../../data/hooks/useLibraryFoodMutations';
import type { CopyTarget } from '../../data/hooks/useCopyLibraryItem';
import { ActionConfirmModal } from './components/ActionConfirmModal';
import { CopyItemModal } from './components/CopyItemModal';
import { formatLibraryDeleteError } from './library-delete';
import { useFoodsPagedQuery } from '../../data/hooks/usePagedResources';
import { loadNextPage } from '../../data/hooks/usePagedList';
import { QueryResult } from '../../components/AsyncStatus';
import { PagedListFooter } from '../../components/PagedListFooter';
import { FoodLibraryRow } from './components/FoodLibraryRow';
import { FoodMicronutrientChips } from './components/FoodMicronutrientChips';
import { FoodCreateFields } from './components/LibraryCreateFormFields';
import { LibraryCreateCta } from './components/LibraryCreateCta';
import { LibraryCreateModal } from './components/LibraryCreateModal';
import {
  buildFoodPayload,
  CATEGORY_FILTER_KEYS,
  EMPTY_FOOD_FORM,
  FoodCreateFormState,
  isCategoryFilter,
  isTypeFilter,
  isUnitFilter,
  resolveFoodFormError,
  TYPE_FILTER_KEYS,
  UNIT_FILTER_KEYS,
} from './foods.helpers';
import { createFieldSetter } from './libraryCreateForm.utils';
import { LIST_KEYS } from '../../layout/list-context';
import { useListContext } from '../../layout/useListContext';

const COLORS = {
  bg: colors.background,
  card: colors.surface,
  muted: colors.textMuted,
  text: colors.text,
};

export function LibraryFoodsScreen(): React.JSX.Element {
  const vm = useFoodsViewModel();
  return <LibraryFoodsView {...vm} />;
}

function useFoodsViewModel() {
  const { t } = useTranslation();
  const state = useFoodState();
  const [expandedId, setExpandedId] = useState('');
  const form = useFoodCreateForm();
  const removal = useFoodRemoval(t);
  const listQuery = useFoodsPagedQuery({
    query: state.query,
    servingUnit: state.activeUnitFilter === 'all' ? undefined : state.activeUnitFilter,
    foodType: state.activeTypeFilter === 'all' ? undefined : state.activeTypeFilter,
    foodCategory: state.activeCategoryFilter === 'all' ? undefined : state.activeCategoryFilter,
  });
  return {
    ...state,
    expandedId,
    ...buildFoodChips(t),
    ...form,
    ...removal,
    listQuery,
    ...buildFoodActions(state, form, t),
    onToggleDetail: (itemId: string) => setExpandedId((current) => (current === itemId ? '' : itemId)),
    t,
  };
}

function useFoodRemoval(t: (key: string, options?: Record<string, unknown>) => string) {
  const [copyTarget, setCopyTarget] = useState<CopyTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteError, setDeleteError] = useState<null | string>(null);
  const deleteMutation = useDeleteFoodMutation();
  return {
    cancelDelete: () => {
      setDeleteError(null);
      setDeleteTarget(null);
    },
    confirmDelete: () => {
      if (!deleteTarget) return;
      deleteMutation.mutate(deleteTarget.id, {
        onError: (error) =>
          setDeleteError(
            formatLibraryDeleteError(error, deleteTarget.name, t as Parameters<typeof formatLibraryDeleteError>[2]),
          ),
        onSuccess: () => setDeleteTarget(null),
      });
    },
    copyTarget,
    deleteError,
    deleteMutation,
    deleteTarget,
    requestDelete: (target: { id: string; name: string }) => {
      setDeleteError(null);
      setDeleteTarget(target);
    },
    setCopyTarget,
  };
}

function useFoodState() {
  const [createError, setCreateError] = React.useState('');
  const [createModalVisible, setCreateModalVisible] = React.useState(false);
  const [filters, setFilters] = useListContext(LIST_KEYS.libraryFoods, {
    activeCategoryFilter: 'all' as (typeof CATEGORY_FILTER_KEYS)[number],
    activeTypeFilter: 'all' as (typeof TYPE_FILTER_KEYS)[number],
    activeUnitFilter: 'all' as (typeof UNIT_FILTER_KEYS)[number],
    query: '',
  });
  return {
    activeCategoryFilter: isCategoryFilter(filters.activeCategoryFilter) ? filters.activeCategoryFilter : 'all',
    activeTypeFilter: isTypeFilter(filters.activeTypeFilter) ? filters.activeTypeFilter : 'all',
    activeUnitFilter: isUnitFilter(filters.activeUnitFilter) ? filters.activeUnitFilter : 'all',
    createError,
    createModalVisible,
    query: filters.query,
    setActiveCategoryFilter: (activeCategoryFilter: (typeof CATEGORY_FILTER_KEYS)[number]) =>
      setFilters((prev) => ({ ...prev, activeCategoryFilter })),
    setActiveTypeFilter: (activeTypeFilter: (typeof TYPE_FILTER_KEYS)[number]) =>
      setFilters((prev) => ({ ...prev, activeTypeFilter })),
    setActiveUnitFilter: (activeUnitFilter: (typeof UNIT_FILTER_KEYS)[number]) =>
      setFilters((prev) => ({ ...prev, activeUnitFilter })),
    setCreateError,
    setCreateModalVisible,
    setQuery: (query: string) => setFilters((prev) => ({ ...prev, query })),
  };
}

function useFoodCreateForm() {
  const [form, setForm] = useState<FoodCreateFormState>(EMPTY_FOOD_FORM);
  const createMutation = useCreateFoodMutation();
  return {
    createMutation,
    form,
    resetForm: () => setForm(EMPTY_FOOD_FORM),
    setField: createFieldSetter(setForm),
    setServingUnit: (value: string) => setForm((current) => ({ ...current, servingUnit: value })),
  };
}

function buildFoodActions(
  state: ReturnType<typeof useFoodState>,
  form: ReturnType<typeof useFoodCreateForm>,
  t: (key: string) => string,
) {
  return {
    onCloseCreateModal: () => state.setCreateModalVisible(false),
    onCreate: () => createFood(form, state.setCreateError, state.setCreateModalVisible, t),
    onOpenCreateModal: () => state.setCreateModalVisible(true),
    onSelectCategoryFilter: (id: string) => state.setActiveCategoryFilter(isCategoryFilter(id) ? id : 'all'),
    onSelectTypeFilter: (id: string) => state.setActiveTypeFilter(isTypeFilter(id) ? id : 'all'),
    onSelectUnitFilter: (id: string) => state.setActiveUnitFilter(isUnitFilter(id) ? id : 'all'),
  };
}

function createFood(
  formState: ReturnType<typeof useFoodCreateForm>,
  setCreateError: (value: string) => void,
  setCreateModalVisible: (value: boolean) => void,
  t: (key: string) => string,
): void {
  const error = resolveFoodFormError(formState.form, t);
  if (error) {
    setCreateError(error);
    return;
  }
  setCreateError('');
  formState.createMutation.mutate(
    {
      ...buildFoodPayload(formState.form),
      name: formState.form.name.trim(),
    },
    {
      onError: (requestError) => setCreateError(requestError.message),
      onSuccess: () => {
        formState.resetForm();
        setCreateModalVisible(false);
      },
    },
  );
}

type ViewModel = ReturnType<typeof useFoodsViewModel>;

function LibraryFoodsView(props: ViewModel): React.JSX.Element {
  return (
    <ScrollView
      contentContainerStyle={styles.page}
      onScroll={(event) => loadNextPage(event, props.listQuery)}
      scrollEventThrottle={200}
    >
      <Text style={styles.title}>{props.t('coach.library.foods.title')}</Text>
      <Text style={styles.subtitle}>{props.t('coach.library.foods.subtitle')}</Text>
      {renderSearchCard(props)}
      {renderCreateCta(props)}
      {renderCreateModal(props)}
      <CopyItemModal onClose={() => props.setCopyTarget(null)} target={props.copyTarget} />
      <ActionConfirmModal
        cancelLabel={props.t('common.cancel')}
        confirmLabel={props.t('coach.library.exercises.actions.delete')}
        errorMessage={props.deleteError}
        isLoading={props.deleteMutation.isPending}
        message={props.t('coach.library.deleteConfirm.message', { name: props.deleteTarget?.name ?? '' })}
        onCancel={props.cancelDelete}
        onConfirm={props.confirmDelete}
        title={props.t('coach.library.deleteConfirm.title')}
        visible={Boolean(props.deleteTarget)}
      />
      <View style={styles.card}>{renderList(props)}</View>
    </ScrollView>
  );
}

function renderCreateCta(props: ViewModel): React.JSX.Element {
  return (
    <LibraryCreateCta
      buttonLabel={props.t('coach.library.actions.create')}
      onPress={props.onOpenCreateModal}
      subtitle={props.t('coach.library.foods.cta.subtitle')}
      title={props.t('coach.library.foods.cta.title')}
    />
  );
}

function renderCreateModal(props: ViewModel): React.JSX.Element {
  return (
    <LibraryCreateModal
      cancelLabel={props.t('coach.clients.modal.cancel')}
      isSubmitting={props.createMutation.isPending}
      onClose={props.onCloseCreateModal}
      onSubmit={props.onCreate}
      submitLabel={props.t('coach.library.actions.create')}
      submittingLabel={props.t('coach.library.foods.modal.creating')}
      subtitle={props.t('coach.library.foods.modal.subtitle')}
      title={props.t('coach.library.foods.modal.title')}
      visible={props.createModalVisible}
    >
      <FilterChips
        activeId={props.form.servingUnit || 'all'}
        items={props.unitOptions}
        onSelect={(id) => props.setServingUnit(id === 'all' ? '' : id)}
      />
      <FoodCreateFields form={props.form} setField={props.setField} t={props.t} />
      <FoodMicronutrientChips selected={props.form.micronutrients} setField={props.setField} t={props.t} />
      {props.createError ? <Text style={styles.error}>{props.createError}</Text> : null}
    </LibraryCreateModal>
  );
}

function renderSearchCard(props: ViewModel): React.JSX.Element {
  return (
    <View style={styles.card}>
      <SearchBar
        onChangeText={props.setQuery}
        placeholder={props.t('coach.library.foods.searchPlaceholder')}
        value={props.query}
      />
      <FilterChips activeId={props.activeUnitFilter} items={props.unitFilters} onSelect={props.onSelectUnitFilter} />
      <FilterChips activeId={props.activeTypeFilter} items={props.typeFilters} onSelect={props.onSelectTypeFilter} />
      <FilterChips
        activeId={props.activeCategoryFilter}
        items={props.categoryFilters}
        onSelect={props.onSelectCategoryFilter}
      />
    </View>
  );
}

function renderList(props: ViewModel): React.JSX.Element {
  const items = props.listQuery.items;
  const filtered =
    props.query.trim().length > 0 ||
    props.activeUnitFilter !== 'all' ||
    props.activeTypeFilter !== 'all' ||
    props.activeCategoryFilter !== 'all';
  if (!props.listQuery.isLoading && !props.listQuery.isError && !filtered && items.length === 0) {
    return (
      <EmptyState
        icon={<EmptyIllustration kind={'library'} />}
        actionLabel={props.t('coach.library.list.emptyAction')}
        onAction={props.onOpenCreateModal}
        message={props.t('coach.library.emptyHint')}
        title={props.t('coach.library.empty')}
      />
    );
  }
  return (
    <QueryResult
      emptyIllustration={'library'}
      emptyTitle={props.t('coach.library.empty')}
      skeleton={'rows'}
      error={props.listQuery.error}
      hasActiveFilter={filtered}
      isError={props.listQuery.isError && items.length === 0}
      isLoading={props.listQuery.isLoading}
      itemCount={items.length}
      onRetry={() => void props.listQuery.refetch()}
      onClearFilters={() => {
        props.setQuery('');
        props.onSelectCategoryFilter('all');
        props.onSelectTypeFilter('all');
        props.onSelectUnitFilter('all');
      }}
    >
      <View {...{ dataSet: { 'density-list': 'true' } }} style={styles.list}>
        {items.map((item) => (
          <FoodLibraryRow
            expanded={props.expandedId === item.id}
            item={item}
            key={item.id}
            onCopy={() => props.setCopyTarget({ id: item.id, kind: 'food', name: item.name })}
            onDelete={() => props.requestDelete({ id: item.id, name: item.name })}
            onToggle={() => props.onToggleDetail(item.id)}
            t={props.t}
          />
        ))}
        <PagedListFooter
          hasNextPage={props.listQuery.hasNextPage}
          isFetchingNextPage={props.listQuery.isFetchingNextPage}
          isFetchNextPageError={props.listQuery.isFetchNextPageError}
          onLoadMore={() => void props.listQuery.fetchNextPage()}
        />
      </View>
    </QueryResult>
  );
}

function buildFoodChips(t: (key: string) => string) {
  return {
    unitFilters: mapFilterChips(UNIT_FILTER_KEYS, 'coach.library.foods.filters.unit', t),
    unitOptions: mapFilterChips(UNIT_FILTER_KEYS, 'coach.library.foods.filters.unit', t),
    typeFilters: mapFilterChips(TYPE_FILTER_KEYS, 'coach.library.foods.filters.type', t),
    categoryFilters: CATEGORY_FILTER_KEYS.map((id) => ({
      id,
      label: t(`coach.library.foods.filters.category.${id}`),
    })),
  };
}

function mapFilterChips(ids: readonly string[], keyPrefix: string, t: (key: string) => string) {
  return ids.map((id) => ({ id, label: t(`${keyPrefix}.${id}`) }));
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: radius.lg,
    gap: space.md,
    padding: space.lg,
    width: '100%',
  },
  empty: {
    color: COLORS.muted,
    fontSize: fontSize.sm,
  },
  error: {
    color: colors.danger,
    fontSize: fontSize.xs,
    fontWeight: '700',
  },
  list: {
    gap: space.md,
  },
  page: {
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    gap: space.md,
    minHeight: '100%',
    padding: space.xl,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: fontSize.sm,
    width: '100%',
  },
  title: {
    color: COLORS.text,
    fontSize: fontSize.xxl,
    fontWeight: '800',
    width: '100%',
  },
});
