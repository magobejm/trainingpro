import type { ClientListResponse } from '@trainerpro/shared';
import type { CoachCalendarEvent } from '../../features/coach/CoachCalendarScreen';
import type { Triage } from '../../features/coach/coach-triage-model';
import { createApiClient, type ActiveRole } from '../api-client';

export type CoachStartupAuth = {
  accessToken: string | undefined;
  activeRole: ActiveRole;
  userId: string | null;
};

export function coachQueryOptions<T>(auth: CoachStartupAuth, path: string) {
  return {
    enabled: Boolean(auth.accessToken && auth.activeRole === 'coach'),
    queryFn: () => createApiClient(auth).get<T>(path),
    queryKey: ['coach', auth.userId, auth.activeRole, path, undefined, null] as const,
  };
}

export function coachClientsQueryOptions(auth: CoachStartupAuth) {
  return coachQueryOptions<ClientListResponse>(auth, '/clients');
}

export function coachTodayAgendaQueryOptions(auth: CoachStartupAuth, date: string) {
  const path = '/calendar?' + new URLSearchParams({ dateFrom: date, dateTo: date });
  return coachQueryOptions<{ data: CoachCalendarEvent[] }>(auth, path);
}

export function coachTriageQueryOptions(auth: CoachStartupAuth) {
  return coachQueryOptions<Triage>(auth, '/coach/triage');
}
