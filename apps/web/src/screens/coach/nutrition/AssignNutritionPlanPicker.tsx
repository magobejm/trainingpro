import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { TextField } from '@trainerpro/ui';
import type { ClientView } from '../../../data/hooks/useClientsQuery';
import { filterAssignClients } from '../components/RoutinePlanner/save-routine-modal.logic';
import { styles } from './nutrition.styles';

type Translate = (key: string, options?: Record<string, unknown>) => string;
type PickerClient = Pick<ClientView, 'email' | 'firstName' | 'id' | 'lastName'>;

type Props = {
  assignedIds: string[];
  clients: PickerClient[];
  onSearchChange: (value: string) => void;
  onToggle: (clientId: string) => void;
  search: string;
  selectedIds: string[];
  t: Translate;
};

export function AssignNutritionPlanPicker(props: Props): React.JSX.Element {
  const visible = filterAssignClients(props.clients as ClientView[], props.search, null);
  return (
    <View style={{ gap: 8 }}>
      <TextField
        label={props.t('coach.nutrition.plans.assign.search')}
        onChangeText={props.onSearchChange}
        value={props.search}
      />
      {props.clients.length === 0 ? (
        <Text style={styles.cardMuted}>{props.t('coach.nutrition.plans.assign.noClients')}</Text>
      ) : null}
      {visible.map((client) => {
        const assigned = props.assignedIds.includes(client.id);
        const selected = props.selectedIds.includes(client.id);
        return (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: selected || assigned, disabled: assigned }}
            disabled={assigned}
            key={client.id}
            onPress={() => props.onToggle(client.id)}
            style={[styles.listItem, (selected || assigned) && styles.chipActive]}
          >
            <Text style={styles.cardTitle}>{`${client.firstName} ${client.lastName}`.trim()}</Text>
            {assigned ? (
              <Text style={styles.cardMuted}>{props.t('coach.nutrition.plans.assign.alreadyAssigned')}</Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
