import { EmptyIllustration } from '../../../components/EmptyIllustrations';
import { LoadingState } from '../../../components/AsyncStatus';
import { colors } from '@trainerpro/ui';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { LayoutGrid, List } from 'lucide-react';
import { useLibraryFoodsQuery } from '../../../data/hooks/useLibraryQuery';
import { useDeletePlanMutation, useNutritionMealsQuery, useNutritionPlansQuery } from '../../../data/hooks/useNutrition';
import type { CopyTarget } from '../../../data/hooks/useCopyLibraryItem';
import { DeleteItemModal } from '../components/DeleteItemModal';
import { CopyItemModal } from '../components/CopyItemModal';
import { formatLibraryDeleteError } from '../library-delete';
import type { Crumb } from '../../../layout/crumbs';
import { NutritionCrumbBar } from './nutrition-crumbs';
import { AssignNutritionPlanModal } from './AssignNutritionPlanModal';
import { PlanLibraryCard } from './PlanLibraryCard';
import { styles } from './nutrition.styles';
import { EmptyState } from '@trainerpro/ui';
import type { NutritionPlan, NutritionPlanType } from './nutrition.types';

type Props = {
  crumbs: Crumb[];
  onOpenPlan: (planId: string, type: NutritionPlanType) => void;
  onStartWizard: (type: NutritionPlanType) => void;
};

export function CreatePlanScreen(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const plansQuery = useNutritionPlansQuery();
  const mealsQuery = useNutritionMealsQuery();
  const foodsQuery = useLibraryFoodsQuery({ query: '' });
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [copyTarget, setCopyTarget] = useState<CopyTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [assignPlanId, setAssignPlanId] = useState<null | string>(null);
  const [deleteError, setDeleteError] = useState<null | string>(null);
  const deleteMutation = useDeletePlanMutation();
  const plans = plansQuery.data ?? [];
  const assignPlan: NutritionPlan | null = plans.find((plan) => plan.id === assignPlanId) ?? null;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <NutritionCrumbBar crumbs={props.crumbs} label={t('app.breadcrumb')} />
      <Text style={styles.headerTitle}>{t('coach.nutrition.plans.title')}</Text>
      <Text style={styles.headerSubtitle}>{t('coach.nutrition.plans.subtitle')}</Text>
      <View style={styles.actionRow}>
        <Pressable onPress={() => props.onStartWizard('LIBRE')} style={styles.actionCircle}>
          <View style={styles.iconCircle}>
            <LayoutGrid color={colors.primary} size={24} />
          </View>
          <Text style={styles.actionCircleLabel}>{t('coach.nutrition.plans.free')}</Text>
        </Pressable>
        <Pressable onPress={() => props.onStartWizard('ESTRUCTURADO')} style={styles.actionCircle}>
          <View style={styles.iconCircle}>
            <List color={colors.primary} size={24} />
          </View>
          <Text style={styles.actionCircleLabel}>{t('coach.nutrition.plans.structured')}</Text>
        </Pressable>
      </View>
      <Text style={styles.sectionTitle}>{t('coach.nutrition.plans.saved')}</Text>
      {plansQuery.isLoading ? <LoadingState label={t('coach.nutrition.loading')} /> : null}
      {plans.length === 0 && !plansQuery.isLoading ? (
        <EmptyState icon={<EmptyIllustration kind={'library'} />} title={t('coach.nutrition.plans.empty')} />
      ) : null}
      {plans.map((plan) => (
        <PlanLibraryCard
          foods={foodsQuery.data ?? []}
          key={plan.id}
          meals={mealsQuery.data ?? []}
          onAssign={() => setAssignPlanId(plan.id)}
          onCopy={() => setCopyTarget({ id: plan.id, kind: 'plan', name: plan.name })}
          onDelete={() => {
            setDeleteError(null);
            setDeleteTarget({ id: plan.id, name: plan.name });
          }}
          onOpen={() => props.onOpenPlan(plan.id, plan.type)}
          onTogglePreview={() => setPreviewId((current) => (current === plan.id ? null : plan.id))}
          plan={plan}
          previewOpen={previewId === plan.id}
          t={t}
        />
      ))}
      <AssignNutritionPlanModal onClose={() => setAssignPlanId(null)} plan={assignPlan} t={t} />
      <CopyItemModal onClose={() => setCopyTarget(null)} target={copyTarget} />
      <DeleteItemModal
        error={deleteError}
        isLoading={deleteMutation.isPending}
        name={deleteTarget?.name ?? ''}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteMutation.mutate(deleteTarget.id, {
            onError: (error) => setDeleteError(formatLibraryDeleteError(error, deleteTarget.name, t)),
            onSuccess: () => setDeleteTarget(null),
          });
        }}
        visible={Boolean(deleteTarget)}
      />
    </ScrollView>
  );
}
