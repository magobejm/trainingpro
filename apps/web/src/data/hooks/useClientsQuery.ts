import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import {
  clientListResponseSchema,
  clientMeasurementListSchema,
  clientViewSchema,
  type ClientObjective,
  type ClientView,
} from '@trainerpro/shared';
import { createApiClient } from '../api-client';
import { useAuth } from './use-api-auth';

// Signed media URLs last 1 h: instead of polling, refetch when the data is stale and the tab regains focus.
const CLIENT_STALE_MS = 5 * 60 * 1000;

export type { ClientView };
export type ClientObjectiveView = ClientObjective;

type ListClientObjectivesResponse = {
  items: ClientObjectiveView[];
};

export function clientsListQueryKey(role: string | null | undefined, userId: string | null | undefined) {
  return ['clients', 'list', role, userId] as const;
}

export function clientObjectivesQueryKey(role: string | null | undefined, userId: string | null | undefined) {
  return ['clients', 'objectives', role, userId] as const;
}

export function useClientsQuery(): UseQueryResult<ClientView[], Error> {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth),
    queryFn: () => fetchClients(auth),
    queryKey: clientsListQueryKey(auth?.activeRole, auth?.userId),
    refetchOnWindowFocus: true,
    staleTime: CLIENT_STALE_MS,
  });
}

export function useClientByIdQuery(clientId: string): UseQueryResult<ClientView, Error> {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth) && clientId.length > 0,
    queryFn: () => fetchClientById(auth, clientId),
    queryKey: ['clients', 'detail', clientId, auth?.activeRole, auth?.userId],
    refetchOnWindowFocus: true,
    staleTime: CLIENT_STALE_MS,
  });
}

export type ClientMeasurementView = {
  bodyFatPct?: number | null;
  createdAt: string;
  heightCm: number | null;
  hipCm: number | null;
  id: string;
  measuredAt?: string;
  fcMax?: number | null;
  fcRest?: number | null;
  recordedBy: 'client' | 'coach';
  skinfoldsJson?: Record<string, number> | null;
  waistCm: number | null;
  weightKg: number | null;
};

export function useClientMeasurementsQuery(clientId: string): UseQueryResult<ClientMeasurementView[], Error> {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth) && clientId.length > 0,
    queryFn: () => fetchMeasurements(auth, clientId),
    queryKey: ['clients', 'measurements', clientId, auth?.userId],
  });
}

export function useClientObjectivesQuery(): UseQueryResult<ClientObjectiveView[], Error> {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth),
    queryFn: () => fetchClientObjectives(auth),
    queryKey: clientObjectivesQueryKey(auth?.activeRole, auth?.userId),
  });
}

async function fetchClientById(auth: ReturnType<typeof useAuth>, clientId: string) {
  if (!auth) {
    throw new Error('Missing authenticated context');
  }
  return createApiClient(auth).getParsed(`/clients/${clientId}`, clientViewSchema);
}

export async function fetchClients(auth: ReturnType<typeof useAuth>): Promise<ClientView[]> {
  if (!auth) {
    throw new Error('Missing authenticated context');
  }
  const response = await createApiClient(auth).getParsed('/clients', clientListResponseSchema);
  return response.items;
}

async function fetchMeasurements(auth: ReturnType<typeof useAuth>, clientId: string): Promise<ClientMeasurementView[]> {
  if (!auth) throw new Error('Missing authenticated context');
  const path = `/clients/${clientId}/measurements`;
  const response = await createApiClient(auth).getParsed(path, clientMeasurementListSchema);
  return response.items;
}

export async function fetchClientObjectives(auth: ReturnType<typeof useAuth>): Promise<ClientObjectiveView[]> {
  if (!auth) {
    throw new Error('Missing authenticated context');
  }
  const response = await createApiClient(auth).get<ListClientObjectivesResponse>('/clients/catalog/objectives');
  return response.items.sort((a, b) => a.label.localeCompare(b.label, 'es'));
}
