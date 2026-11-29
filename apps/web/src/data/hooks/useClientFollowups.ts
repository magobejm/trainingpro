import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ClientFollowup, CreateClientFollowup } from '@trainerpro/shared';
import { createApiClient } from '../api-client';
import { useAuth } from './use-api-auth';
import { useFeedbackMutation } from './useFeedbackMutation';

export function useClientFollowups(clientId: string) {
  const auth = useAuth();
  const cache = useQueryClient();
  const query = useQuery({
    enabled: Boolean(clientId && auth?.activeRole === 'coach'),
    queryKey: ['client-followups', auth?.accessToken, clientId],
    queryFn: () => createApiClient(auth!).get<ClientFollowup[]>(`/clients/${clientId}/followups`),
  });
  const create = useFeedbackMutation({
    mutationFn: (input: CreateClientFollowup) => {
      if (!auth) throw new Error('Missing authenticated context');
      return createApiClient(auth).post<ClientFollowup>(`/clients/${clientId}/followups`, input);
    },
    onSuccess: () => refreshFollowups(cache),
  });
  return { query, create };
}

export function useCompleteClientFollowup() {
  const auth = useAuth();
  const cache = useQueryClient();
  return useFeedbackMutation({
    mutationFn: ({ clientId, id }: { clientId: string; id: string }) => {
      if (!auth) throw new Error('Missing authenticated context');
      return createApiClient(auth).post<ClientFollowup>(`/clients/${clientId}/followups/${id}/complete`, {});
    },
    onSuccess: () => refreshFollowups(cache),
  });
}

function refreshFollowups(cache: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    cache.invalidateQueries({ queryKey: ['client-followups'] }),
    cache.invalidateQueries({ queryKey: ['coach', 'triage'] }),
  ]);
}
