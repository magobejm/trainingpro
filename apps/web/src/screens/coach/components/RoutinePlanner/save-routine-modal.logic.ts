import type { ClientView } from '../../../../data/hooks/useClientsQuery';
import { normalizePlanTemplateId } from '../../../../data/normalize-plan-template-id';
import { matchesSearch } from '../../../../utils/normalize-search';

export type ClientRoutineRelation = 'none' | 'same' | 'other';

export type ClientAssignmentStatus = {
  relation: ClientRoutineRelation;
  currentRoutineName: string | null;
};

/**
 * Resolves how a candidate template relates to the client's currently active routine.
 */
export function resolveClientAssignmentStatus(
  client: Pick<ClientView, 'trainingPlanId' | 'trainingPlan'>,
  templateId?: string | null,
): ClientAssignmentStatus {
  const rawClientPlanId = client.trainingPlanId?.trim();
  if (!rawClientPlanId) {
    return { relation: 'none', currentRoutineName: null };
  }

  const currentRoutineName = client.trainingPlan?.name?.trim() || null;
  const normalizedClientPlanId = normalizePlanTemplateId(rawClientPlanId) ?? rawClientPlanId;
  const rawTemplateId = templateId?.trim() || null;
  const normalizedTemplateId = rawTemplateId ? (normalizePlanTemplateId(rawTemplateId) ?? rawTemplateId) : null;

  if (normalizedTemplateId && normalizedClientPlanId === normalizedTemplateId) {
    return { relation: 'same', currentRoutineName };
  }

  return { relation: 'other', currentRoutineName };
}

/**
 * Filters assignable clients by search query (name/email) and selected objective.
 */
export function filterAssignClients(
  clients: ClientView[],
  search: string,
  selectedObjectiveId: string | null,
): ClientView[] {
  return clients.filter((client) => {
    const haystack = `${client.firstName} ${client.lastName} ${client.email}`;
    const nameMatches = matchesSearch(haystack, search);
    const matchesObjective = !selectedObjectiveId || client.objectiveId === selectedObjectiveId;
    return nameMatches && matchesObjective;
  });
}

/**
 * Computes assignment CTA disabled/warning state for the currently selected client.
 */
export function assignButtonState(
  selectedStatus: ClientAssignmentStatus | null,
  isGlobal: boolean,
): { disabled: boolean; isAlreadyAssigned: boolean; isReplacement: boolean } {
  const isAlreadyAssigned = selectedStatus?.relation === 'same' && isGlobal;
  const isReplacement = selectedStatus?.relation === 'other';
  const disabled = !selectedStatus || isAlreadyAssigned;
  return { disabled, isAlreadyAssigned, isReplacement };
}
