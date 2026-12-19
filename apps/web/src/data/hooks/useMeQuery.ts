import { useEffect } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { usableRoles } from '@trainerpro/shared';
import { createApiClient, type ActiveRole } from '../api-client';
import { useAuthStore } from '../../store/auth.store';
import { decodeUserKey } from '../../theme/appearance.logic';

type MeApiResponse = {
  email: string;
  roles: string[];
};

export type MeQueryData = {
  activeRole: ActiveRole;
  email: string;
  roles: ActiveRole[];
};

const ALL_ROLES: ActiveRole[] = ['admin', 'coach', 'client'];

export function useMeQuery(): UseQueryResult<MeQueryData, Error> {
  const accessToken = useAuthStore((state) => state.accessToken);
  const setAvailableRoles = useAuthStore((state) => state.setAvailableRoles);
  const query = useQuery({
    enabled: Boolean(accessToken),
    queryFn: () => fetchMeProfile(accessToken ?? ''),
    queryKey: ['users', 'me', decodeUserKey(accessToken)],
  });
  useSyncAuthState(query.data, setAvailableRoles);
  return query;
}

function useSyncAuthState(data: MeQueryData | undefined, setAvailableRoles: (roles: ActiveRole[]) => void): void {
  useEffect(() => {
    if (!data) {
      return;
    }
    setAvailableRoles(usableRoles(data.roles, 'web'));
  }, [data, setAvailableRoles]);
}

export async function fetchMeProfile(accessToken: string): Promise<MeQueryData> {
  const profile = await createApiClient({ accessToken }).get<MeApiResponse>('/users/me');
  const roles = profile.roles.filter(isActiveRole);
  return {
    activeRole: roles[0] ?? 'client',
    email: profile.email,
    roles,
  };
}

function isActiveRole(role: string): role is ActiveRole {
  return ALL_ROLES.includes(role as ActiveRole);
}
