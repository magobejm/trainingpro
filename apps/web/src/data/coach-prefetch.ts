import { useEffect, useRef } from 'react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { ShellRoute } from '../layout/usePersistentShellRoute';
import { notesListQuery } from '../screens/coach/notes-screen.utils';
import { useAuth, type Auth } from './hooks/use-api-auth';
import { coachChatInboxQueryKey, fetchCoachChatInbox } from './hooks/useChat';
import { clientObjectivesQueryKey, clientsListQueryKey, fetchClientObjectives, fetchClients } from './hooks/useClientsQuery';
import { fetchNutritionPlans, nutritionPlansQueryKey } from './hooks/useNutrition';
import { fetchNotesPage, notesPagedQueryKey } from './hooks/usePagedResources';

export const loadChatScreen = () => import('../screens/coach/ChatScreen').then((mod) => ({ default: mod.ChatScreen }));
export const loadNotesScreen = () => import('../screens/coach/NotesScreen').then((mod) => ({ default: mod.NotesScreen }));
export const loadNutritionScreen = () =>
  import('../screens/coach/nutrition/NutritionScreen').then((mod) => ({ default: mod.NutritionScreen }));

const DEFAULT_NOTES_FILTERS = {
  dateFrom: '',
  dateTo: '',
  historyFilter: 'all' as const,
  selectedClientId: '',
  showAllHistory: false,
};

const PREFETCH_ROUTES: readonly ShellRoute[] = ['coach.chat', 'coach.notes', 'coach.nutrition'];

export type PrefetchAuth = Pick<Auth, 'accessToken' | 'activeRole' | 'userId'>;

export function prefetchCoachRoute(route: ShellRoute, queryClient: QueryClient, auth: PrefetchAuth | null): void {
  if (!auth || auth.activeRole !== 'coach') return;
  if (route === 'coach.notes') {
    void loadNotesScreen();
    void queryClient.prefetchQuery({
      queryFn: () => fetchClients(auth),
      queryKey: clientsListQueryKey(auth.activeRole, auth.userId),
      staleTime: 5 * 60 * 1000,
    });
    void queryClient.prefetchQuery({
      queryFn: () => fetchClientObjectives(auth),
      queryKey: clientObjectivesQueryKey(auth.activeRole, auth.userId),
    });
    const filter = notesListQuery(DEFAULT_NOTES_FILTERS);
    void queryClient.prefetchInfiniteQuery({
      initialPageParam: null as string | null,
      queryFn: ({ pageParam }) => fetchNotesPage(auth, { ...filter, cursor: pageParam }),
      queryKey: notesPagedQueryKey(filter, auth.userId),
    });
    return;
  }
  if (route === 'coach.nutrition') {
    void loadNutritionScreen();
    void queryClient.prefetchQuery({
      queryFn: () => fetchClients(auth),
      queryKey: clientsListQueryKey(auth.activeRole, auth.userId),
      staleTime: 5 * 60 * 1000,
    });
    void queryClient.prefetchQuery({
      queryFn: () => fetchNutritionPlans(auth),
      queryKey: nutritionPlansQueryKey(auth.activeRole, auth.userId),
    });
    return;
  }
  if (route === 'coach.chat') {
    void loadChatScreen();
    void queryClient.prefetchQuery({
      queryFn: () => fetchClients(auth),
      queryKey: clientsListQueryKey(auth.activeRole, auth.userId),
      staleTime: 5 * 60 * 1000,
    });
    void queryClient.prefetchQuery({
      queryFn: () => fetchCoachChatInbox(auth),
      queryKey: coachChatInboxQueryKey(auth.activeRole),
    });
  }
}

export function useCoachShellPrefetch(activeRole: 'admin' | 'coach'): void {
  const queryClient = useQueryClient();
  const auth = useAuth();
  const warmedKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (activeRole !== 'coach' || !auth || auth.activeRole !== 'coach') return;
    const key = `${auth.activeRole}:${auth.userId ?? ''}`;
    if (warmedKeyRef.current === key) return;
    warmedKeyRef.current = key;
    const warm = () => {
      for (const route of PREFETCH_ROUTES) {
        prefetchCoachRoute(route, queryClient, auth);
      }
    };
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      const handle = window.requestIdleCallback(warm, { timeout: 1200 });
      return () => window.cancelIdleCallback(handle);
    }
    const timer = setTimeout(warm, 400);
    return () => clearTimeout(timer);
  }, [activeRole, auth, queryClient]);
}
