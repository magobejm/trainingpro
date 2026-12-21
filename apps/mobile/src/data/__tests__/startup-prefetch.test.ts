import { QueryClient } from '@tanstack/react-query';
import type { ClientRoutine, ClientRoutineDay } from '@trainerpro/shared';
import { ForbiddenApiError } from '../api-client';
import { prefetchStartupData, shouldHoldStartupSplash, shouldSpeculateClientPrefetch } from '../startup-prefetch';

const mockGet = jest.fn<Promise<unknown>, [string]>();

jest.mock('../api-client', () => {
  const actual = jest.requireActual<typeof import('../api-client')>('../api-client');
  return {
    ...actual,
    createApiClient: () => ({ get: (path: string) => mockGet(path) }),
  };
});

jest.mock('../auth-service', () => ({
  handleUnauthorized: jest.fn().mockResolvedValue(false),
}));

jest.mock('../offline/session-draft', () => ({
  readSessionDraft: jest.fn().mockResolvedValue(null),
  rememberSession: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../store/auth.store', () => ({
  useAuthStore: jest.fn(),
}));

const currentDay: ClientRoutineDay = {
  dayIndex: 1,
  exercises: [],
  id: 'day-current',
  notes: null,
  title: 'Empuje',
};

const routineFixture: ClientRoutine = {
  expectedCompletionDays: 7,
  id: 'routine-1',
  name: 'Fuerza',
  objectives: [],
  planDays: [currentDay],
};

const today = new Date(2026, 11, 19);

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: 1, staleTime: 60_000 } },
  });
}

describe('startup-prefetch policies (#222)', () => {
  it('speculates client prefetch only for client role or fresh login with client hint', () => {
    expect(shouldSpeculateClientPrefetch({ activeRole: 'client', availableRoles: ['client'], lastRoleHint: null })).toBe(
      true,
    );
    expect(shouldSpeculateClientPrefetch({ activeRole: null, availableRoles: [], lastRoleHint: 'client' })).toBe(true);
    expect(
      shouldSpeculateClientPrefetch({ activeRole: null, availableRoles: ['coach', 'client'], lastRoleHint: 'client' }),
    ).toBe(false);
    expect(shouldSpeculateClientPrefetch({ activeRole: null, availableRoles: [], lastRoleHint: 'coach' })).toBe(false);
    expect(shouldSpeculateClientPrefetch({ activeRole: 'coach', availableRoles: ['coach'], lastRoleHint: 'client' })).toBe(
      false,
    );
  });

  it('holds splash only for client without cache until routine settles or times out', () => {
    expect(
      shouldHoldStartupSplash({ activeRole: 'client', hasRoutineCache: false, routineSettled: false, timedOut: false }),
    ).toBe(true);
    expect(
      shouldHoldStartupSplash({ activeRole: 'client', hasRoutineCache: true, routineSettled: false, timedOut: false }),
    ).toBe(false);
    expect(
      shouldHoldStartupSplash({ activeRole: 'client', hasRoutineCache: false, routineSettled: true, timedOut: false }),
    ).toBe(false);
    expect(
      shouldHoldStartupSplash({ activeRole: 'client', hasRoutineCache: false, routineSettled: false, timedOut: true }),
    ).toBe(false);
    expect(
      shouldHoldStartupSplash({ activeRole: 'coach', hasRoutineCache: false, routineSettled: false, timedOut: false }),
    ).toBe(false);
  });
});

describe('prefetchStartupData client flow (#222)', () => {
  beforeEach(() => {
    mockGet.mockReset();
  });

  it('launches critical client queries in parallel and chains session + historical plan day', async () => {
    mockGet.mockImplementation(async (path: string) => {
      if (path === '/users/me') return { email: 'c@test.com', roles: ['client'] };
      if (path === '/clients/me/routine') return routineFixture;
      if (path === '/clients/me') return { id: 'c-1', name: 'Ana' };
      if (path.startsWith('/clients/me/sessions?')) return [];
      if (path.startsWith('/clients/me/calendar?')) {
        return {
          data: [
            {
              color: null,
              content: null,
              date: '2026-12-19',
              id: 'ev-1',
              planDayId: 'day-current',
              planDayTitle: 'Empuje',
              sessionId: 'sess-today',
              time: null,
              title: 'Empuje',
              type: 'workout',
            },
            {
              color: null,
              content: null,
              date: '2026-12-19',
              id: 'ev-2',
              planDayId: 'day-old',
              planDayTitle: 'Pierna antigua',
              sessionId: null,
              time: null,
              title: 'Pierna antigua',
              type: 'workout',
            },
          ],
        };
      }
      if (path === '/sessions/sess-today?includeOutcome=true') return { id: 'sess-today' };
      if (path === '/clients/me/plan-days/day-old?on=2026-12-19') return { ...currentDay, id: 'day-old' };
      throw new Error(`Unexpected path: ${path}`);
    });

    const qc = makeQueryClient();
    const handle = prefetchStartupData({
      accessToken: 'tok-client',
      activeRole: 'client',
      availableRoles: ['client'],
      lastRoleHint: 'client',
      queryClient: qc,
      today,
      userId: 'u-1',
    });
    await handle.done;

    const calledPaths = mockGet.mock.calls.map(([path]) => path);
    expect(calledPaths).toEqual(
      expect.arrayContaining([
        '/users/me',
        '/clients/me/routine',
        '/clients/me',
        '/clients/me/sessions?dateFrom=2026-12-19&dateTo=2026-12-19',
        '/sessions/sess-today?includeOutcome=true',
        '/clients/me/plan-days/day-old?on=2026-12-19',
      ]),
    );
    expect(calledPaths.some((p) => p.includes('/clients/me/plan-days/day-current'))).toBe(false);
    expect(qc.getQueryData(['clients', 'me', 'plan-days', 'day-current', '2026-12-19'])).toEqual(currentDay);
    expect(qc.getQueryData(['session', 'sess-today', 'client'])).toEqual({ id: 'sess-today' });
    qc.clear();
  });
});

describe('prefetchStartupData speculative 403 and coach (#222)', () => {
  beforeEach(() => {
    mockGet.mockReset();
  });

  it('silences speculative 403 errors and cleans client cache when account is coach-only', async () => {
    mockGet.mockImplementation(async (path: string) => {
      if (path === '/users/me') return { email: 'coach@test.com', roles: ['coach'] };
      throw new ForbiddenApiError('Forbidden', 403);
    });

    const qc = makeQueryClient();
    const handle = prefetchStartupData({
      accessToken: 'tok-coach',
      activeRole: null,
      availableRoles: [],
      lastRoleHint: 'client',
      queryClient: qc,
      today,
      userId: 'u-coach',
    });
    await handle.done;

    const routineCalls = mockGet.mock.calls.filter(([path]) => path === '/clients/me/routine');
    expect(routineCalls).toHaveLength(1);
    expect(qc.getQueryCache().findAll({ queryKey: ['clients', 'me'] })).toHaveLength(0);
    qc.clear();
  });

  it('prefetches coach home queries with exact useCoachQuery keys', async () => {
    mockGet.mockImplementation(async (path: string) => {
      if (path === '/users/me') return { email: 'coach@test.com', roles: ['coach'] };
      return { data: [] };
    });

    const qc = makeQueryClient();
    const handle = prefetchStartupData({
      accessToken: 'tok-coach',
      activeRole: 'coach',
      availableRoles: ['coach'],
      lastRoleHint: 'coach',
      queryClient: qc,
      today,
      userId: 'u-coach',
    });
    await handle.done;

    expect(qc.getQueryState(['coach', 'u-coach', 'coach', '/clients', undefined, null])?.status).toBe('success');
    expect(
      qc.getQueryState(['coach', 'u-coach', 'coach', '/calendar?dateFrom=2026-12-19&dateTo=2026-12-19', undefined, null])
        ?.status,
    ).toBe('success');
    expect(qc.getQueryState(['coach', 'u-coach', 'coach', '/coach/triage', undefined, null])?.status).toBe('success');
    qc.clear();
  });
});
