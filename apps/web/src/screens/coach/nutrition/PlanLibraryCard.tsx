import React from 'react';
import { Text, View } from 'react-native';
import { UserPlus } from 'lucide-react';
import { Button, IconButton, colors } from '@trainerpro/ui';
import { assignedClientNames } from './assign-nutrition-plan.logic';
import { PlanContentView } from './PlanContentView';
import { styles } from './nutrition.styles';
import type { NutritionMeal, NutritionPlan } from './nutrition.types';

type Translate = (key: string, options?: Record<string, unknown>) => string;

type Props = {
  foods: Array<{ id: string; servingUnit?: string | null }>;
  meals: NutritionMeal[];
  onAssign: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onOpen: () => void;
  onTogglePreview: () => void;
  plan: NutritionPlan;
  previewOpen: boolean;
  t: Translate;
};

export function PlanLibraryCard(props: Props): React.JSX.Element {
  const { plan, t } = props;
  const names = assignedClientNames(plan);
  return (
    <View style={styles.card}>
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
        <Text style={[styles.cardTitle, { flex: 1 }]}>{plan.name}</Text>
        <IconButton
          accessibilityLabel={t('common.assign')}
          icon={() => <UserPlus color={colors.primary} size={16} />}
          onPress={props.onAssign}
          size={28}
        />
      </View>
      <Text style={styles.cardMuted}>
        {plan.type === 'LIBRE' ? t('coach.nutrition.plans.free') : t('coach.nutrition.plans.structured')}
      </Text>
      <Text style={styles.cardMuted}>
        {names.length > 0
          ? t('coach.nutrition.plans.assignedTo', { names: names.join(', ') })
          : t('coach.nutrition.plans.assignedNone')}
      </Text>
      <Button
        label={props.previewOpen ? t('coach.nutrition.client.hideContent') : t('coach.nutrition.client.viewContent')}
        onPress={props.onTogglePreview}
        size="sm"
        style={styles.addButton}
        variant="secondary"
      />
      <Button
        label={t('coach.nutrition.plans.open')}
        onPress={props.onOpen}
        size="sm"
        style={styles.addButton}
        variant="ghost"
      />
      <PlanCardActions onCopy={props.onCopy} onDelete={props.onDelete} t={t} />
      {props.previewOpen ? (
        <PlanContentView content={plan.content} foods={props.foods} meals={props.meals} t={t} type={plan.type} />
      ) : null}
    </View>
  );
}

function PlanCardActions(props: { onCopy: () => void; onDelete: () => void; t: Translate }): React.JSX.Element {
  return (
    <>
      <Button
        label={props.t('coach.library.copy.action')}
        onPress={props.onCopy}
        size="sm"
        style={styles.addButton}
        variant="secondary"
      />
      <Button
        label={props.t('coach.library.exercises.actions.delete')}
        onPress={props.onDelete}
        size="sm"
        style={styles.addButton}
        variant="danger"
      />
    </>
  );
}
