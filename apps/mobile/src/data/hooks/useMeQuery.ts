import { useEffect } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { usableRoles } from '@trainerpro/shared';
import { useAuthStore } from '../../store/auth.store';
import { createApiClient, ForbiddenApiError, type ActiveRole, UnauthorizedApiError } from '../api-client';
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
  const activeRole = useAuthStore((state) => state.activeRole);
  const setAvailableRoles = useAuthStore((state) => state.setAvailableRoles);
  const query = useQuery({
    enabled: Boolean(accessToken),
    queryFn: () => fetchMeWithFallback(accessToken ?? '', activeRole),
    queryKey: ['users', 'me', activeRole],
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

/** The probed role only proves the profile loads; the role to work with is the person's choice. */
function useSyncAuthState(data: MeQueryData | undefined, setAvailableRoles: (roles: ActiveRole[]) => void): void {
  useEffect(() => {
    if (!data) {
      return;
    }
    setAvailableRoles(usableRoles(data.roles, 'mobile'));
  }, [data, setAvailableRoles]);
}

async function fetchMeWithFallback(accessToken: string, preferredRole: ActiveRole | null): Promise<MeQueryData> {
  let lastError: Error | null = null;
  let probes = 0;
  for (const role of buildRoleCandidates(preferredRole)) {
    probes += 1;
    try {
      const profile = await fetchMe(accessToken, role);
      const roles = normalizeRoles(profile.roles, role);
      markStartupStep('role_resolved', { probes, roleCount: roles.length });
      return {
        activeRole: role,
        email: profile.email,
        roles,
      };
    } catch (caught) {
      if (!isRoleError(caught)) {
        throw asError(caught);
      }
      lastError = asError(caught);
    }
  }
  throw lastError ?? new Error('Unable to load authenticated profile');
}

function buildRoleCandidates(preferredRole: ActiveRole | null): ActiveRole[] {
  if (!preferredRole) {
    return ALL_ROLES;
  }
  return [preferredRole, ...ALL_ROLES.filter((role) => role !== preferredRole)];
}

function normalizeRoles(input: string[], activeRole: ActiveRole): ActiveRole[] {
  const detected = input.filter(isActiveRole);
  if (detected.includes(activeRole)) {
    return detected;
  }
  return [activeRole, ...detected];
}

function fetchMe(accessToken: string, activeRole: ActiveRole): Promise<MeApiResponse> {
  return createApiClient({ accessToken, activeRole, skipUnauthorizedHandler: true }).get<MeApiResponse>('/users/me');
}

function isRoleError(error: unknown): boolean {
  return error instanceof UnauthorizedApiError || error instanceof ForbiddenApiError;
}

function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error('Unexpected profile error');
}

function isActiveRole(role: string): role is ActiveRole {
  return ALL_ROLES.includes(role as ActiveRole);
}
