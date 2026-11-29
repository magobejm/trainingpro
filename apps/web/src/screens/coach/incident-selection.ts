import { reviveClientId } from '../../layout/useListContext';

export type IncidentSelection = { clientId: string; fromProfile: boolean; incidentId?: string };

export function reviveIncidentSelection(stored: IncidentSelection | null, initial: IncidentSelection): IncidentSelection {
  const revived = reviveClientId(stored, initial);
  return {
    clientId: revived.clientId,
    fromProfile: Boolean(stored?.clientId && stored.fromProfile),
    incidentId: stored?.clientId === revived.clientId ? (stored?.incidentId ?? '') : '',
  };
}

export function prioritizeIncident<T extends { id: string }>(incidents: T[], incidentId: string): T[] {
  return [...incidents].sort((a, b) => Number(b.id === incidentId) - Number(a.id === incidentId));
}
