import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchClients = vi.fn().mockResolvedValue([]);
const fetchClientObjectives = vi.fn().mockResolvedValue([]);
const fetchCoachChatInbox = vi.fn().mockResolvedValue([]);
const fetchNutritionPlans = vi.fn().mockResolvedValue([]);
const fetchNotesPage = vi.fn().mockResolvedValue({ items: [], nextCursor: null });

vi.mock('./hooks/useClientsQuery', () => ({
  clientObjectivesQueryKey: (role: string | null | undefined, userId: string | null | undefined) => [
    'clients',
    'objectives',
    role,
    userId,
  ],
  clientsListQueryKey: (role: string | null | undefined, userId: string | null | undefined) => [
    'clients',
    'list',
    role,
    userId,
  ],
  fetchClientObjectives: (...args: unknown[]) => fetchClientObjectives(...args),
  fetchClients: (...args: unknown[]) => fetchClients(...args),
}));

vi.mock('./hooks/useChat', () => ({
  coachChatInboxQueryKey: (role: string | null | undefined) => ['chat-inbox', role],
  fetchCoachChatInbox: (...args: unknown[]) => fetchCoachChatInbox(...args),
}));

vi.mock('./hooks/useNutrition', () => ({
  fetchNutritionPlans: (...args: unknown[]) => fetchNutritionPlans(...args),
  nutritionPlansQueryKey: (role: string | null | undefined, userId: string | null | undefined) => [
    'nutrition',
    'plans',
    role,
    userId,
  ],
}));

vi.mock('./hooks/usePagedResources', () => ({
  fetchNotesPage: (...args: unknown[]) => fetchNotesPage(...args),
  notesPagedQueryKey: (filter: unknown, userId: string | null | undefined) => ['notes', 'paged', filter, userId],
}));

vi.mock('../screens/coach/ChatScreen', () => ({ ChatScreen: () => null }));
vi.mock('../screens/coach/NotesScreen', () => ({ NotesScreen: () => null }));
vi.mock('../screens/coach/nutrition/NutritionScreen', () => ({ NutritionScreen: () => null }));

import { prefetchCoachRoute } from './coach-prefetch';

const coachAuth = { accessToken: 'tok', activeRole: 'coach' as const, userId: 'u-1' };

beforeEach(() => {
  vi.clearAllMocks();
});

describe('prefetchCoachRoute (#272)', () => {
  it('does nothing when auth is missing or role is not coach', () => {
    const qc = new QueryClient();
    prefetchCoachRoute('coach.chat', qc, null);
    prefetchCoachRoute('coach.notes', qc, { accessToken: 'tok', activeRole: 'admin', userId: 'a-1' });
    expect(fetchClients).not.toHaveBeenCalled();
    expect(fetchCoachChatInbox).not.toHaveBeenCalled();
    expect(fetchNotesPage).not.toHaveBeenCalled();
    expect(fetchNutritionPlans).not.toHaveBeenCalled();
  });

  it('prefetches clients, objectives, and first notes page for coach.notes', async () => {
    const qc = new QueryClient();
    prefetchCoachRoute('coach.notes', qc, coachAuth);
    await Promise.resolve();
    expect(fetchClients).toHaveBeenCalledWith(coachAuth);
    expect(fetchClientObjectives).toHaveBeenCalledWith(coachAuth);
    expect(fetchNotesPage).toHaveBeenCalledTimes(1);
    const keys = qc
      .getQueryCache()
      .getAll()
      .map((query) => query.queryKey[0]);
    expect(keys).toContain('clients');
    expect(keys).toContain('notes');
  });

  it('prefetches clients and plans for coach.nutrition, and deduplicates clients for coach.chat', async () => {
    const qc = new QueryClient();
    prefetchCoachRoute('coach.nutrition', qc, coachAuth);
    prefetchCoachRoute('coach.chat', qc, coachAuth);
    await Promise.resolve();
    expect(fetchNutritionPlans).toHaveBeenCalledWith(coachAuth);
    expect(fetchCoachChatInbox).toHaveBeenCalledWith(coachAuth);
    expect(fetchClients).toHaveBeenCalledTimes(1);
    const keys = qc
      .getQueryCache()
      .getAll()
      .map((query) => query.queryKey[0]);
    expect(keys).toContain('clients');
    expect(keys).toContain('nutrition');
    expect(keys).toContain('chat-inbox');
  });
});
