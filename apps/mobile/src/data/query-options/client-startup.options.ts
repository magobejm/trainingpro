import type { QueryClient } from '@tanstack/react-query';
import type { ClientRoutine, ClientRoutineDay, SessionView } from '@trainerpro/shared';
import { ApiClientError, createApiClient } from '../api-client';
import type { Auth } from '../hooks/use-api-auth';
import type { ClientCalendarEvent, ClientSessionSummary } from '../hooks/useClientCalendar';
import type { ClientMe } from '../hooks/useClientMeQuery';
import { readSessionDraft, rememberSession } from '../offline/session-draft';
import { QUERY_CACHE_MS } from '../query-persistence';
import { markStartupStep } from '../startup-metrics';

export const CLIENT_PROFILE_STALE_MS = 5 * 60_000;
export const CLIENT_ROUTINE_STALE_MS = 5 * 60_000;
export const CLIENT_CALENDAR_STALE_MS = 2 * 60_000;
export const PREFETCH_SESSION_STALE_MS = 60_000;
export const PRIVATE_MEDIA_REFRESH_MS = 30 * 60 * 1000;

export function clientProfileQueryOptions(accessToken: string | null) {
  return {
    enabled: Boolean(accessToken),
    gcTime: QUERY_CACHE_MS,
    networkMode: 'offlineFirst' as const,
    queryFn: () => createApiClient({ accessToken: accessToken ?? '', activeRole: 'client' }).get<ClientMe>('/clients/me'),
    queryKey: ['clients', 'me', 'profile'] as const,
    refetchInterval: PRIVATE_MEDIA_REFRESH_MS,
    refetchIntervalInBackground: false,
    staleTime: CLIENT_PROFILE_STALE_MS,
  };
}

export function clientRoutineQueryOptions(accessToken: string | null) {
  return {
    enabled: Boolean(accessToken),
    gcTime: QUERY_CACHE_MS,
    networkMode: 'offlineFirst' as const,
    queryFn: async () => {
      const routine = await createApiClient({ accessToken: accessToken ?? '', activeRole: 'client' }).get<ClientRoutine>(
        '/clients/me/routine',
      );
      const dayCount = routine.planDays.length;
      const exerciseCount = routine.planDays.reduce((sum, day) => sum + day.exercises.length, 0);
      markStartupStep('routine_network_loaded', {
        bytes: JSON.stringify(routine).length,
        dayCount,
        exerciseCount,
      });
      return routine;
    },
    queryKey: ['clients', 'me', 'routine'] as const,
    staleTime: CLIENT_ROUTINE_STALE_MS,
  };
}

export function clientCalendarEventsQueryOptions(auth: Auth | null, dateFrom: string, dateTo: string) {
  return {
    enabled: Boolean(auth),
    gcTime: QUERY_CACHE_MS,
    networkMode: 'offlineFirst' as const,
    queryFn: async (): Promise<{ data: ClientCalendarEvent[] }> => {
      if (!auth) throw new Error('Missing authenticated context');
      return createApiClient(auth).get<{ data: ClientCalendarEvent[] }>(
        `/clients/me/calendar?dateFrom=${dateFrom}&dateTo=${dateTo}`,
      );
    },
    queryKey: ['clients', 'me', 'calendar', dateFrom, dateTo] as const,
    staleTime: CLIENT_CALENDAR_STALE_MS,
  };
}

export function clientCalendarSessionsQueryOptions(auth: Auth | null, dateFrom: string, dateTo: string) {
  return {
    enabled: Boolean(auth),
    gcTime: QUERY_CACHE_MS,
    networkMode: 'offlineFirst' as const,
    queryFn: async (): Promise<ClientSessionSummary[]> => {
      if (!auth) throw new Error('Missing authenticated context');
      return createApiClient(auth).get<ClientSessionSummary[]>(`/clients/me/sessions?dateFrom=${dateFrom}&dateTo=${dateTo}`);
    },
    queryKey: ['clients', 'me', 'sessions', dateFrom, dateTo] as const,
    staleTime: CLIENT_CALENDAR_STALE_MS,
  };
}

export function clientPlanDayQueryOptions(accessToken: string | null, planDayId: string | null, on?: string | null) {
  return {
    enabled: Boolean(accessToken && planDayId),
    gcTime: QUERY_CACHE_MS,
    networkMode: 'offlineFirst' as const,
    queryFn: () => {
      const date = on ? `?on=${on}` : '';
      return createApiClient({ accessToken: accessToken ?? '', activeRole: 'client' }).get<ClientRoutineDay>(
        `/clients/me/plan-days/${planDayId}${date}`,
      );
    },
    queryKey: ['clients', 'me', 'plan-days', planDayId, on ?? 'today'] as const,
    staleTime: CLIENT_ROUTINE_STALE_MS,
  };
}

export async function readSessionOrDraft(auth: Auth | null, sessionId: string): Promise<SessionView> {
  if (!auth) {
    throw new Error('Missing authenticated context');
  }
  try {
    const session = await createApiClient(auth).get<SessionView>(`/sessions/${sessionId}?includeOutcome=true`);
    await rememberSession(session);
    return session;
  } catch (error) {
    if (error instanceof ApiClientError) throw error;
    const draft = await readSessionDraft(sessionId);
    if (draft?.session) return draft.session;
    throw error;
  }
}

export function sessionQueryOptions(auth: Auth | null, sessionId: string) {
  return {
    enabled: Boolean(auth) && sessionId.length > 0,
    gcTime: QUERY_CACHE_MS,
    networkMode: 'offlineFirst' as const,
    queryFn: () => readSessionOrDraft(auth, sessionId),
    queryKey: ['session', sessionId, auth?.activeRole] as const,
  };
}

/** Seeds today's plan-days cache entries from the loaded routine without overwriting fresher dated data. */
export function seedTodayPlanDaysFromRoutine(queryClient: QueryClient, routine: ClientRoutine, todayStr: string): void {
  for (const day of routine.planDays) {
    for (const suffix of ['today', todayStr] as const) {
      const key = ['clients', 'me', 'plan-days', day.id, suffix] as const;
      const state = queryClient.getQueryState(key);
      if (!state || state.dataUpdatedAt <= 0) {
        queryClient.setQueryData(key, day);
      }
    }
  }
}
