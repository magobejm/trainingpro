import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { createApiClient } from '../api-client';
import { useAuth } from './use-api-auth';

export type CoachView = {
  activeClientCount: number;
  archivedAt: null | string;
  coachMembershipId: string;
  email: string;
  firstName?: null | string;
  isActive: boolean;
  lastName?: null | string;
  userId: string;
};

export function useCoachesQuery(): UseQueryResult<CoachView[], Error> {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth),
    queryFn: () => fetchCoaches(auth),
    queryKey: ['coaches', 'list', 'active', auth?.activeRole, auth?.userId],
  });
}

export function useArchivedCoachesQuery(): UseQueryResult<CoachView[], Error> {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth),
    queryFn: () => fetchArchivedCoaches(auth),
    queryKey: ['coaches', 'list', 'archived', auth?.activeRole, auth?.userId],
  });
}

async function fetchCoaches(auth: ReturnType<typeof useAuth>): Promise<CoachView[]> {
  if (!auth) {
    throw new Error('Missing authenticated context');
  }
  return createApiClient(auth).get<CoachView[]>('/coaches');
}

async function fetchArchivedCoaches(auth: ReturnType<typeof useAuth>): Promise<CoachView[]> {
  if (!auth) {
    throw new Error('Missing authenticated context');
  }
  return createApiClient(auth).get<CoachView[]>('/coaches', { archived: 'true' });
}

export function useCoachClientEmailsQuery(coachMembershipId: string | null): UseQueryResult<{ emails: string[] }, Error> {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth && coachMembershipId),
    queryFn: () => fetchCoachClientEmails(auth, coachMembershipId ?? ''),
    queryKey: ['coaches', 'client-emails', coachMembershipId, auth?.activeRole, auth?.userId],
  });
}

async function fetchCoachClientEmails(
  auth: ReturnType<typeof useAuth>,
  coachMembershipId: string,
): Promise<{ emails: string[] }> {
  if (!auth) {
    throw new Error('Missing authenticated context');
  }
  return createApiClient(auth).get<{ emails: string[] }>(`/coaches/${coachMembershipId}/client-emails`);
}
