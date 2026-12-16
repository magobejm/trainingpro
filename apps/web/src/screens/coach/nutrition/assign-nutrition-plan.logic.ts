import type { BulkRow } from '../../../data/hooks/useBulkClients';
import type { NutritionPlan } from './nutrition.types';

type WithAssigned = Pick<NutritionPlan, 'assignedClients'>;

export function assignedClientNames(plan: WithAssigned): string[] {
  return (plan.assignedClients ?? []).map((client) => `${client.firstName} ${client.lastName}`.trim());
}

export function assignedClientIds(plan: WithAssigned): string[] {
  return (plan.assignedClients ?? []).map((client) => client.id);
}

export function toggleClientId(selected: string[], clientId: string): string[] {
  return selected.includes(clientId) ? selected.filter((id) => id !== clientId) : [...selected, clientId];
}

export function failedClientIds(results: BulkRow[]): string[] {
  return results.filter((row) => row.status === 'error').map((row) => row.clientId);
}
