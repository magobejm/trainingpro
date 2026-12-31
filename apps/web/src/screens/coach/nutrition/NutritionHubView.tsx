import { QueryResult } from '../../../components/AsyncStatus';
import { colors } from '@trainerpro/ui';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigate } from 'react-router';
import { Apple, ClipboardList, Search } from 'lucide-react';
import { useClientsQuery } from '../../../data/hooks/useClientsQuery';
import { useClientsNutritionPlansQuery, useNutritionPlansQuery } from '../../../data/hooks/useNutrition';
import { clientPath } from '../../../layout/shell-routes';
import { AssignNutritionPlanModal } from './AssignNutritionPlanModal';
import { clientPlanRows, mergeClientPlanMaps, planMapFromLibraryPlans } from './nutrition-hub.model';
import { styles } from './nutrition.styles';
import type { NutritionPlan } from './nutrition.types';

type Props = {
  onOpenCreatePlan: () => void;
  onOpenFoodSearch: () => void;
  onOpenMeals: () => void;
};

export function NutritionHubView(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const clientsQuery = useClientsQuery();
  const plansQuery = useNutritionPlansQuery();
  const clients = clientsQuery.data ?? [];
  const clientPlansQuery = useClientsNutritionPlansQuery(clients.map((client) => client.id));
  const [assignPlanId, setAssignPlanId] = useState<string | null>(null);
  const plans = plansQuery.data ?? [];
  const mergedPlans = mergeClientPlanMaps(planMapFromLibraryPlans(plans), clientPlansQuery.data);
  const rows = clientPlanRows(clients, mergedPlans, clientPlansQuery.pendingClientIds);
  const assignPlan = plans.find((plan) => plan.id === assignPlanId) ?? null;
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('coach.nutrition.title')}</Text>
        <Text style={styles.headerSubtitle}>{t('coach.nutrition.subtitle')}</Text>
      </View>
      <HubActions
        onOpenCreatePlan={props.onOpenCreatePlan}
        onOpenFoodSearch={props.onOpenFoodSearch}
        onOpenMeals={props.onOpenMeals}
        t={t}
      />
      <Text style={styles.sectionTitle}>{t('coach.nutrition.hub.clientsTitle')}</Text>
      <QueryResult
        emptyIllustration={'clients'}
        emptyTitle={t('coach.nutrition.hub.noClients')}
        itemCount={rows.length}
        isLoading={clientsQuery.isLoading && clients.length === 0}
        isError={clientsQuery.isError && clients.length === 0}
        error={clientsQuery.error ?? plansQuery.error}
        onRetry={() => {
          void clientsQuery.refetch();
          void plansQuery.refetch();
        }}
        skeleton={'rows'}
      />
      {rows.map((row) => (
        <Pressable key={row.id} onPress={() => navigate(clientPath(row.id, 'nutrition'))} style={styles.listItem}>
          <Text style={styles.cardTitle}>{row.name}</Text>
          <Text style={styles.cardMuted}>
            {row.planName ?? (row.isLoadingPlan ? t('coach.nutrition.hub.loadingPlan') : t('coach.nutrition.hub.noPlan'))}
          </Text>
        </Pressable>
      ))}
      <PlanAssignList isLoading={plansQuery.isLoading} onAssign={setAssignPlanId} plans={plans} t={t} />
      <AssignNutritionPlanModal onClose={() => setAssignPlanId(null)} plan={assignPlan} t={t} />
    </ScrollView>
  );
}

function HubActions(props: {
  onOpenCreatePlan: () => void;
  onOpenFoodSearch: () => void;
  onOpenMeals: () => void;
  t: (key: string) => string;
}): React.JSX.Element {
  return (
    <View style={styles.actionRow}>
      <HubAction
        icon={<Apple color={colors.primary} size={24} />}
        label={props.t('coach.nutrition.hub.createdMeals')}
        onPress={props.onOpenMeals}
      />
      <HubAction
        icon={<ClipboardList color={colors.primary} size={24} />}
        label={props.t('coach.nutrition.hub.createPlan')}
        onPress={props.onOpenCreatePlan}
      />
      <HubAction
        icon={<Search color={colors.primary} size={24} />}
        label={props.t('coach.nutrition.hub.foodSearch')}
        onPress={props.onOpenFoodSearch}
      />
    </View>
  );
}

function HubAction(props: { icon: React.JSX.Element; label: string; onPress: () => void }): React.JSX.Element {
  return (
    <Pressable onPress={props.onPress} style={styles.actionCircle}>
      <View style={styles.iconCircle}>{props.icon}</View>
      <Text style={styles.actionCircleLabel}>{props.label}</Text>
    </Pressable>
  );
}

function PlanAssignList(props: {
  isLoading: boolean;
  onAssign: (planId: string) => void;
  plans: NutritionPlan[];
  t: (key: string, options?: Record<string, unknown>) => string;
}): React.JSX.Element {
  return (
    <View>
      <Text style={styles.sectionTitle}>{props.t('coach.nutrition.hub.plansTitle')}</Text>
      {props.plans.length === 0 ? (
        <Text style={styles.cardMuted}>
          {props.isLoading ? props.t('coach.nutrition.hub.loadingPlans') : props.t('coach.nutrition.plans.empty')}
        </Text>
      ) : null}
      {props.plans.map((plan) => (
        <View key={plan.id} style={styles.listItem}>
          <Text style={styles.cardTitle}>{plan.name}</Text>
          <Pressable onPress={() => props.onAssign(plan.id)} style={styles.addButton}>
            <Text style={styles.cardTitle}>{props.t('common.assign')}</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}
