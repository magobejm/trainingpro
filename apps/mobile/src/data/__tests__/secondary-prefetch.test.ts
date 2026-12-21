import { QueryClient } from '@tanstack/react-query';
import {
  IDLE_PREFETCH_DELAY_MS,
  prefetchChatTarget,
  prefetchNutritionTarget,
  prefetchProgressTarget,
  prefetchRoutineTarget,
  prefetchWellnessTarget,
  scheduleClientIdlePrefetch,
  type SecondaryPrefetchAuth,
} from '../secondary-prefetch';
import { buildDefaultWellnessRange } from '../../screens/client/client-mood.helpers';
import { buildDefaultProgressRange } from '../hooks/useProgressQuery';

const mockGet = jest.fn<Promise<unknown>, [string]>();
const mockGetParsed = jest.fn<Promise<unknown>, [string, unknown]>();
const mockCancelInteraction = jest.fn();

jest.mock('@trainerpro/ui', () => ({ useToast: () => ({ error: jest.fn(), success: jest.fn() }) }), { virtual: true });

jest.mock('react-native', () => ({
  InteractionManager: {
    runAfterInteractions: (callback: () => void) => {
      callback();
      return { cancel: mockCancelInteraction };
    },
  },
}));

jest.mock('../api-client', () => {
  const actual = jest.requireActual<typeof import('../api-client')>('../api-client');
  return {
    ...actual,
    createApiClient: () => ({
      get: (path: string) => mockGet(path),
      getParsed: (path: string, schema: unknown) => mockGetParsed(path, schema),
    }),
  };
});

jest.mock('../../store/auth.store', () => ({
  useAuthStore: jest.fn(),
}));

const auth: SecondaryPrefetchAuth = {
  accessToken: 'tok-client',
  activeRole: 'client',
  userId: 'user-1',
};

const todayKey = '2026-12-19';

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
  });
}

function setOnlineStatus(online: boolean | undefined): void {
  if (online === undefined) {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: undefined });
    return;
  }
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: online } });
}

describe('scheduleClientIdlePrefetch (#224)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockGet.mockReset();
    mockGetParsed.mockReset();
    mockCancelInteraction.mockReset();
    setOnlineStatus(true);
    mockGet.mockResolvedValue({ id: 'thread-1', items: [] });
  });

  afterEach(() => {
    jest.useRealTimers();
    setOnlineStatus(undefined);
  });

  it('fires nutrition, today logs, and chat thread after delay without duplicating fresh data', async () => {
    const qc = makeQueryClient();
    const cancel = scheduleClientIdlePrefetch(qc, auth, todayKey);
    expect(mockGet).not.toHaveBeenCalled();

    jest.advanceTimersByTime(IDLE_PREFETCH_DELAY_MS);
    await Promise.resolve();
    for (let i = 0; i < 8; i += 1) await Promise.resolve();

    expect(mockGet.mock.calls.map(([path]) => path)).toEqual(
      expect.arrayContaining([
        '/clients/me/nutrition',
        `/clients/me/nutrition/logs?from=${todayKey}&to=${todayKey}`,
        '/chat/thread',
      ]),
    );
    expect(qc.getQueryState(['clients', 'me', 'nutrition'])?.status).toBe('success');
    expect(qc.getQueryState(['clients', 'me', 'nutrition', 'logs', todayKey, 'tok-client'])?.status).toBe('success');
    expect(qc.getQueryState(['chat-thread', 'client', 'user-1', 'self'])?.status).toBe('success');

    mockGet.mockClear();
    prefetchNutritionTarget(qc, auth, todayKey);
    await Promise.resolve();
    expect(mockGet).not.toHaveBeenCalled();
    cancel();
    qc.clear();
  });

  it('cancels pending idle prefetch before delay without firing requests', async () => {
    const qc = makeQueryClient();
    const cancel = scheduleClientIdlePrefetch(qc, auth, todayKey);
    cancel();
    jest.advanceTimersByTime(IDLE_PREFETCH_DELAY_MS * 2);
    await Promise.resolve();

    expect(mockCancelInteraction).toHaveBeenCalledTimes(1);
    expect(mockGet).not.toHaveBeenCalled();
    qc.clear();
  });

  it('skips idle and press-in prefetch when offline', async () => {
    setOnlineStatus(false);
    const qc = makeQueryClient();
    const cancel = scheduleClientIdlePrefetch(qc, auth, todayKey);
    jest.advanceTimersByTime(IDLE_PREFETCH_DELAY_MS * 2);
    prefetchNutritionTarget(qc, auth, todayKey);
    prefetchProgressTarget(qc, auth);
    prefetchWellnessTarget(qc, auth);
    prefetchRoutineTarget(qc, auth, todayKey);
    prefetchChatTarget(qc, auth);
    await Promise.resolve();

    expect(mockGet).not.toHaveBeenCalled();
    expect(mockGetParsed).not.toHaveBeenCalled();
    cancel();
    qc.clear();
  });
});

describe('onPressIn target prefetch helpers (#224)', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockGetParsed.mockReset();
    setOnlineStatus(true);
    mockGet.mockResolvedValue({ data: [], id: 'thread-1', items: [] });
    mockGetParsed.mockResolvedValue([]);
  });

  afterEach(() => {
    setOnlineStatus(undefined);
  });

  it('prefetches progress, wellness, and routine targets with exact queryKeys', async () => {
    const qc = makeQueryClient();
    const fixedToday = new Date('2026-12-19T12:00:00Z');
    const progressRange = buildDefaultProgressRange('progress', fixedToday);
    const wellnessRange = buildDefaultWellnessRange();

    prefetchProgressTarget(qc, auth, fixedToday);
    prefetchWellnessTarget(qc, auth);
    prefetchRoutineTarget(qc, auth, todayKey);
    await new Promise((resolve) => setImmediate(resolve));

    expect(qc.getQueryState(['client-progress', 'routines', 'client'])?.status).toBe('success');
    expect(qc.getQueryState(['progress', 'overview', progressRange.from, progressRange.to, 'client'])?.status).toBe(
      'success',
    );
    expect(qc.getQueryState(['clients', 'me', 'wellness', wellnessRange.dateFrom, wellnessRange.dateTo])?.status).toBe(
      'success',
    );
    expect(qc.getQueryState(['clients', 'me', 'physical-test-schedules', todayKey, todayKey])?.status).toBe('success');
    qc.clear();
  });

  it('prefetches chat messages only when thread id is already cached', async () => {
    const qc = makeQueryClient();
    prefetchChatTarget(qc, auth);
    await new Promise((resolve) => setImmediate(resolve));
    expect(mockGet).toHaveBeenCalledWith('/chat/thread');
    expect(mockGetParsed).not.toHaveBeenCalled();

    qc.setQueryData(['chat-thread', 'client', 'user-1', 'self'], { id: 'thread-42' });
    prefetchChatTarget(qc, auth);
    await new Promise((resolve) => setImmediate(resolve));
    expect(mockGetParsed).toHaveBeenCalledWith('/chat/messages?threadId=thread-42', expect.anything());
    expect(qc.getQueryState(['chat-messages', 'client', 'thread-42'])?.status).toBe('success');
    qc.clear();
  });
});
