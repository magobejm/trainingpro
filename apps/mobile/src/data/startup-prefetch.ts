import { useEffect, useRef, useState } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import type { ClientRoutine } from '@trainerpro/shared';
import { formatLocalDate, getMoveWindowRange } from '../screens/client/routine-schedule.utils';
import { useAuthStore } from '../store/auth.store';
import { ForbiddenApiError, type ActiveRole } from './api-client';
import type { ClientCalendarEvent } from './hooks/useClientCalendar';
import { fetchMeProfile, type MeQueryData } from './hooks/useMeQuery';
import {
  PREFETCH_SESSION_STALE_MS,
  clientCalendarEventsQueryOptions,
  clientCalendarSessionsQueryOptions,
  clientPlanDayQueryOptions,
  clientProfileQueryOptions,
  clientRoutineQueryOptions,
  seedTodayPlanDaysFromRoutine,
  sessionQueryOptions,
} from './query-options/client-startup.options';
import {
  coachClientsQueryOptions,
  coachTodayAgendaQueryOptions,
  coachTriageQueryOptions,
} from './query-options/coach-startup.options';

export const STARTUP_SPLASH_TIMEOUT_MS = 2_000;
const ME_STALE_MS = 10 * 60_000;

export type StartupPrefetchInput = {
  accessToken: string;
  activeRole: ActiveRole | null;
  availableRoles: ActiveRole[];
  lastRoleHint: ActiveRole | null;
  queryClient: QueryClient;
  today?: Date;
  userId: string | null;
};

export type StartupPrefetchHandle = {
  done: Promise<void>;
  routineSettled: Promise<void>;
};

export function shouldSpeculateClientPrefetch(input: {
  activeRole: ActiveRole | null;
  availableRoles: ActiveRole[];
  lastRoleHint: ActiveRole | null;
}): boolean {
  if (input.activeRole === 'client') return true;
  return input.activeRole === null && input.availableRoles.length === 0 && input.lastRoleHint === 'client';
}

export function shouldHoldStartupSplash(input: {
  activeRole: ActiveRole | null;
  hasRoutineCache: boolean;
  routineSettled: boolean;
  timedOut: boolean;
}): boolean {
  if (input.timedOut || input.activeRole !== 'client') return false;
  if (input.hasRoutineCache || input.routineSettled) return false;
  return true;
}

function shouldRetrySpeculative(failureCount: number, error: unknown): boolean {
  if (error instanceof ForbiddenApiError) return false;
  return failureCount < 1;
}

async function chainClientFollowUps(
  queryClient: QueryClient,
  accessToken: string,
  todayKey: string,
  routine: ClientRoutine | undefined,
  calendarData: { data: ClientCalendarEvent[] } | undefined,
): Promise<void> {
  if (routine) {
    seedTodayPlanDaysFromRoutine(queryClient, routine, todayKey);
  }
  if (!calendarData) return;
  const todayWorkouts = calendarData.data.filter(
    (event) => event.type === 'workout' && event.date.slice(0, 10) === todayKey,
  );
  const auth = { accessToken, activeRole: 'client' as const };
  const knownDayIds = new Set(routine?.planDays.map((day) => day.id) ?? []);
  const seenSessions = new Set<string>();
  const seenPlanDays = new Set<string>();
  const tasks: Promise<unknown>[] = [];

  for (const event of todayWorkouts) {
    if (event.sessionId && !seenSessions.has(event.sessionId)) {
      seenSessions.add(event.sessionId);
      tasks.push(
        queryClient
          .prefetchQuery({
            ...sessionQueryOptions(auth, event.sessionId),
            staleTime: PREFETCH_SESSION_STALE_MS,
          })
          .catch(() => undefined),
      );
    }
    if (routine && event.planDayId && !knownDayIds.has(event.planDayId) && !seenPlanDays.has(event.planDayId)) {
      seenPlanDays.add(event.planDayId);
      tasks.push(
        queryClient.prefetchQuery(clientPlanDayQueryOptions(accessToken, event.planDayId, todayKey)).catch(() => undefined),
      );
    }
  }
  await Promise.allSettled(tasks);
}

function prefetchClientCritical(
  queryClient: QueryClient,
  accessToken: string,
  today: Date,
  todayKey: string,
  speculative: boolean,
): { followUpsPromise: Promise<void>; routineSettled: Promise<void> } {
  const auth = { accessToken, activeRole: 'client' as const };
  const window = getMoveWindowRange(today);
  const retryOption = speculative ? { retry: shouldRetrySpeculative } : {};

  const routinePromise = queryClient
    .prefetchQuery({ ...clientRoutineQueryOptions(accessToken), ...retryOption })
    .catch(() => undefined);
  const calendarPromise = queryClient
    .prefetchQuery({ ...clientCalendarEventsQueryOptions(auth, window.from, window.to), ...retryOption })
    .catch(() => undefined);
  const profilePromise = queryClient
    .prefetchQuery({ ...clientProfileQueryOptions(accessToken), ...retryOption })
    .catch(() => undefined);
  const sessionsPromise = queryClient
    .prefetchQuery({ ...clientCalendarSessionsQueryOptions(auth, todayKey, todayKey), ...retryOption })
    .catch(() => undefined);

  const followUpsPromise = Promise.allSettled([routinePromise, calendarPromise]).then(async () => {
    const routine = queryClient.getQueryData<ClientRoutine>(['clients', 'me', 'routine']);
    const calendarData = queryClient.getQueryData<{ data: ClientCalendarEvent[] }>([
      'clients',
      'me',
      'calendar',
      window.from,
      window.to,
    ]);
    await chainClientFollowUps(queryClient, accessToken, todayKey, routine, calendarData);
    await Promise.allSettled([profilePromise, sessionsPromise]);
  });

  return { followUpsPromise, routineSettled: routinePromise };
}

function prefetchCoachCritical(
  queryClient: QueryClient,
  auth: { accessToken: string; activeRole: 'coach'; userId: string | null },
  todayKey: string,
): Promise<void> {
  return Promise.allSettled([
    queryClient.prefetchQuery(coachClientsQueryOptions(auth)).catch(() => undefined),
    queryClient.prefetchQuery(coachTodayAgendaQueryOptions(auth, todayKey)).catch(() => undefined),
    queryClient.prefetchQuery(coachTriageQueryOptions(auth)).catch(() => undefined),
  ]).then(() => undefined);
}

/** Launches startup queries in parallel as soon as an access token is available. */
export function prefetchStartupData(input: StartupPrefetchInput): StartupPrefetchHandle {
  const { accessToken, activeRole, availableRoles, lastRoleHint, queryClient, userId } = input;
  const today = input.today ?? new Date();
  const todayKey = formatLocalDate(today);

  const mePromise = queryClient
    .prefetchQuery({
      queryFn: () => fetchMeProfile(accessToken),
      queryKey: ['users', 'me', userId],
      staleTime: ME_STALE_MS,
    })
    .catch(() => undefined);

  const speculateClient = shouldSpeculateClientPrefetch({ activeRole, availableRoles, lastRoleHint });
  if (speculateClient) {
    const isSpeculative = activeRole !== 'client';
    const { followUpsPromise, routineSettled } = prefetchClientCritical(
      queryClient,
      accessToken,
      today,
      todayKey,
      isSpeculative,
    );
    const cleanupPromise = isSpeculative
      ? mePromise.then(() => {
          const me = queryClient.getQueryData<MeQueryData>(['users', 'me', userId]);
          if (me && !me.roles.includes('client')) {
            queryClient.removeQueries({ queryKey: ['clients', 'me'] });
          }
        })
      : Promise.resolve();
    return {
      done: Promise.allSettled([mePromise, followUpsPromise, cleanupPromise]).then(() => undefined),
      routineSettled,
    };
  }

  if (activeRole === 'coach') {
    const coachPromise = prefetchCoachCritical(queryClient, { accessToken, activeRole: 'coach', userId }, todayKey);
    return {
      done: Promise.allSettled([mePromise, coachPromise]).then(() => undefined),
      routineSettled: Promise.resolve(),
    };
  }

  return {
    done: mePromise.then(() => undefined),
    routineSettled: Promise.resolve(),
  };
}

export function useStartupPrefetch(
  queryClient: QueryClient,
  enabled: boolean,
): { routineSettled: boolean; timedOut: boolean } {
  const accessToken = useAuthStore((state) => state.accessToken);
  const activeRole = useAuthStore((state) => state.activeRole);
  const availableRoles = useAuthStore((state) => state.availableRoles);
  const lastRoleHint = useAuthStore((state) => state.lastRoleHint);
  const userId = useAuthStore((state) => state.userId);
  const lastRunKeyRef = useRef<string | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const [timedOutKey, setTimedOutKey] = useState<string | null>(null);

  const runKey = enabled && accessToken ? `${userId ?? ''}:${accessToken}:${activeRole ?? ''}` : null;

  useEffect(() => {
    if (!runKey || !accessToken) {
      lastRunKeyRef.current = null;
      return undefined;
    }
    if (lastRunKeyRef.current === runKey) return undefined;
    lastRunKeyRef.current = runKey;

    let active = true;
    const handle = prefetchStartupData({
      accessToken,
      activeRole,
      availableRoles,
      lastRoleHint,
      queryClient,
      userId,
    });
    void handle.routineSettled.finally(() => {
      if (active) setSettledKey(runKey);
    });

    const needsSplashTimer =
      shouldSpeculateClientPrefetch({ activeRole, availableRoles, lastRoleHint }) &&
      !queryClient.getQueryData(['clients', 'me', 'routine']);
    if (!needsSplashTimer) {
      return () => {
        active = false;
      };
    }

    const timer = setTimeout(() => {
      if (active) setTimedOutKey(runKey);
    }, STARTUP_SPLASH_TIMEOUT_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [accessToken, activeRole, availableRoles, lastRoleHint, queryClient, runKey, userId]);

  return {
    routineSettled: Boolean(runKey) && settledKey === runKey,
    timedOut: Boolean(runKey) && timedOutKey === runKey,
  };
}
