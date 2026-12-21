import { useCallback } from 'react';
import { InteractionManager } from 'react-native';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { buildDefaultWellnessRange } from '../screens/client/client-mood.helpers';
import { localDateKey } from '../screens/client/daily-checkin.utils';
import { useAuthStore } from '../store/auth.store';
import type { TabId } from '../theme/primitives';
import { chatThreadQueryOptions, type ChatThreadResponse } from './hooks/useChat';
import { chatMessagesQueryOptions } from './hooks/useChatHistoryQuery';
import { clientNutritionQueryOptions } from './hooks/useClientNutrition';
import { clientWellnessQueryOptions } from './hooks/useClientWellness';
import { nutritionLogsQueryOptions } from './hooks/useNutritionLogs';
import { physicalTestSchedulesQueryOptions } from './hooks/usePhysicalTests';
import { buildDefaultProgressRange, progressOverviewQueryOptions } from './hooks/useProgressQuery';
import { progressRoutinesQueryOptions } from '../screens/client/progress/use-progress-dashboard';

export const IDLE_PREFETCH_DELAY_MS = 500;

export type SecondaryPrefetchAuth = {
  accessToken: string;
  activeRole: 'client';
  userId: string | null;
};

export function isNavigatorOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

function canPrefetch(auth: SecondaryPrefetchAuth | null): auth is SecondaryPrefetchAuth {
  return Boolean(auth) && isNavigatorOnline();
}

export function prefetchNutritionTarget(
  queryClient: QueryClient,
  auth: SecondaryPrefetchAuth | null,
  todayKey: string,
): void {
  if (!canPrefetch(auth)) return;
  void queryClient.prefetchQuery(clientNutritionQueryOptions(auth)).catch(() => undefined);
  void queryClient.prefetchQuery(nutritionLogsQueryOptions(auth, todayKey)).catch(() => undefined);
}

export function prefetchChatTarget(queryClient: QueryClient, auth: SecondaryPrefetchAuth | null): void {
  if (!canPrefetch(auth)) return;
  const threadOpts = chatThreadQueryOptions(auth);
  void queryClient.prefetchQuery(threadOpts).catch(() => undefined);
  const cachedThread = queryClient.getQueryData<ChatThreadResponse>(threadOpts.queryKey);
  if (cachedThread?.id) {
    void queryClient.prefetchQuery(chatMessagesQueryOptions(queryClient, auth, cachedThread.id)).catch(() => undefined);
  }
}

export function prefetchProgressTarget(
  queryClient: QueryClient,
  auth: SecondaryPrefetchAuth | null,
  today: Date = new Date(),
): void {
  if (!canPrefetch(auth)) return;
  void queryClient.prefetchQuery(progressRoutinesQueryOptions(auth)).catch(() => undefined);
  void queryClient
    .prefetchQuery(progressOverviewQueryOptions(auth, buildDefaultProgressRange('progress', today)))
    .catch(() => undefined);
}

export function prefetchWellnessTarget(queryClient: QueryClient, auth: SecondaryPrefetchAuth | null): void {
  if (!canPrefetch(auth)) return;
  const range = buildDefaultWellnessRange();
  void queryClient.prefetchQuery(clientWellnessQueryOptions(auth, range.dateFrom, range.dateTo)).catch(() => undefined);
}

export function prefetchRoutineTarget(queryClient: QueryClient, auth: SecondaryPrefetchAuth | null, todayKey: string): void {
  if (!canPrefetch(auth)) return;
  void queryClient.prefetchQuery(physicalTestSchedulesQueryOptions(auth, todayKey, todayKey)).catch(() => undefined);
}

/** Schedules low-priority nutrition + chat thread prefetch after Home renders and interactions settle. */
export function scheduleClientIdlePrefetch(
  queryClient: QueryClient,
  auth: SecondaryPrefetchAuth | null,
  todayKey: string,
  options: { delayMs?: number } = {},
): () => void {
  if (!canPrefetch(auth)) return () => undefined;
  const delayMs = options.delayMs ?? IDLE_PREFETCH_DELAY_MS;
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const interaction = InteractionManager.runAfterInteractions(() => {
    if (cancelled || !isNavigatorOnline()) return;
    timer = setTimeout(() => {
      if (cancelled || !isNavigatorOnline()) return;
      prefetchNutritionTarget(queryClient, auth, todayKey);
      void queryClient.prefetchQuery(chatThreadQueryOptions(auth)).catch(() => undefined);
    }, delayMs);
  });
  return () => {
    cancelled = true;
    interaction?.cancel?.();
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };
}

/** Returns an `onPressIn` handler for client bottom navigation tabs. */
export function useClientTabPrefetch(): (tab: TabId) => void {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);
  const activeRole = useAuthStore((state) => state.activeRole);
  const userId = useAuthStore((state) => state.userId);
  return useCallback(
    (tab: TabId) => {
      if (!accessToken || activeRole !== 'client') return;
      const auth: SecondaryPrefetchAuth = { accessToken, activeRole, userId };
      if (tab === 'chat') prefetchChatTarget(queryClient, auth);
      else if (tab === 'nutrition') prefetchNutritionTarget(queryClient, auth, localDateKey());
      else if (tab === 'routine') prefetchRoutineTarget(queryClient, auth, localDateKey());
    },
    [accessToken, activeRole, queryClient, userId],
  );
}
