import { useEffect } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { usableRoles } from '@trainerpro/shared';
import { useAuthStore } from '../../store/auth.store';
import { createApiClient, type ActiveRole, UnauthorizedApiError } from '../api-client';
import { handleUnauthorized } from '../auth-service';
import { markStartupStep } from '../startup-metrics';

type MeApiResponse = {
  email: string;
  roles: string[];
};

export type MeQueryData = {
  activeRole: ActiveRole;
  email: string;
  roles: ActiveRole[];
};

/** El perfil y los roles cambian muy poco: no se repiten en cada renovación del token. */
const ME_STALE_MS = 10 * 60_000;

const ALL_ROLES: ActiveRole[] = ['admin', 'coach', 'client'];

export function useMeQuery(): UseQueryResult<MeQueryData, Error> {
  const accessToken = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.userId);
  const setAvailableRoles = useAuthStore((state) => state.setAvailableRoles);
  const query = useQuery({
    enabled: Boolean(accessToken),
    queryFn: () => fetchMeProfile(accessToken ?? ''),
    queryKey: ['users', 'me', userId],
    staleTime: ME_STALE_MS,
  });
  useHandleUnauthorized(query.error);
  useSyncAuthState(query.data, setAvailableRoles);
  return query;
}

function useHandleUnauthorized(error: Error | null): void {
  useEffect(() => {
    if (error instanceof UnauthorizedApiError) {
      void handleUnauthorized();
    }
  }, [error]);
}

function useSyncAuthState(data: MeQueryData | undefined, setAvailableRoles: (roles: ActiveRole[]) => void): void {
  useEffect(() => {
    if (!data) {
      return;
    }
    setAvailableRoles(usableRoles(data.roles, 'mobile'));
  }, [data, setAvailableRoles]);
}

export async function fetchMeProfile(accessToken: string): Promise<MeQueryData> {
  const profile = await createApiClient({ accessToken, skipUnauthorizedHandler: true }).get<MeApiResponse>('/users/me');
  const roles = profile.roles.filter(isActiveRole);
  markStartupStep('role_resolved', { probes: 1, roleCount: roles.length });
  return {
    activeRole: roles[0] ?? 'client',
    email: profile.email,
    roles,
  };
}

function isActiveRole(role: string): role is ActiveRole {
  return ALL_ROLES.includes(role as ActiveRole);
}
