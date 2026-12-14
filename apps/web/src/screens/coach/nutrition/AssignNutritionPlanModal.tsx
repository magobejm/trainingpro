import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { Button, Modal, useToast } from '@trainerpro/ui';
import { useBulkClientsMutation } from '../../../data/hooks/useBulkClients';
import { useClientsQuery } from '../../../data/hooks/useClientsQuery';
import { assignedClientIds, failedClientIds, toggleClientId } from './assign-nutrition-plan.logic';
import { AssignNutritionPlanPicker } from './AssignNutritionPlanPicker';
import { styles } from './nutrition.styles';
import type { NutritionPlan } from './nutrition.types';

type Translate = (key: string, options?: Record<string, unknown>) => string;

type Props = { onClose: () => void; plan: NutritionPlan | null; t: Translate };

export function AssignNutritionPlanModal(props: Props): React.JSX.Element | null {
  const { data: clients = [] } = useClientsQuery();
  const bulk = useBulkClientsMutation();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState<null | string>(null);
  useEffect(() => {
    setSearch('');
    setSelectedIds([]);
    setError(null);
  }, [props.plan?.id]);
  if (!props.plan) return null;
  const plan = props.plan;

  const confirm = () => {
    setError(null);
    bulk.mutate(
      { action: { action: 'assignNutritionPlan', planId: plan.id }, clientIds: selectedIds },
      {
        onError: () => setError(props.t('coach.nutrition.client.assignError')),
        onSuccess: (result) => {
          const failed = failedClientIds(result.results);
          if (failed.length === 0) {
            toast.success(props.t('coach.nutrition.plans.assign.done', { count: selectedIds.length }));
            props.onClose();
            return;
          }
          setSelectedIds(failed);
          setError(props.t('coach.nutrition.plans.assign.partialError', { count: failed.length }));
        },
      },
    );
  };

  return (
    <Modal
      closeLabel={props.t('common.close')}
      dismissOnOverlay
      footer={
        <Button
          disabled={selectedIds.length === 0 || bulk.isPending}
          label={props.t('coach.nutrition.plans.assign.confirm', { count: selectedIds.length })}
          loading={bulk.isPending}
          onPress={confirm}
        />
      }
      onClose={props.onClose}
      title={props.t('coach.nutrition.plans.assign.title', { name: plan.name })}
      visible
    >
      {error ? <Text style={styles.cardMuted}>{error}</Text> : null}
      <Text style={styles.cardMuted}>{props.t('coach.nutrition.plans.assign.replaceHint')}</Text>
      <AssignNutritionPlanPicker
        assignedIds={assignedClientIds(plan)}
        clients={clients}
        onSearchChange={setSearch}
        onToggle={(clientId) => setSelectedIds((current) => toggleClientId(current, clientId))}
        search={search}
        selectedIds={selectedIds}
        t={props.t}
      />
    </Modal>
  );
}
