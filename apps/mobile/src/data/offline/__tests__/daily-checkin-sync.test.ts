import { createApiClient } from '../../api-client';
import { createAuthStateStorage } from '../../auth-storage';
import { useAuthStore } from '../../../store/auth.store';
import { useDailyCheckinStore } from '../../../store/daily-checkin.store';
import { requestDailyCheckinFlush } from '../daily-checkin-sync';

jest.mock('../../api-client', () => ({ createApiClient: jest.fn(), deviceTimezoneOffsetMinutes: () => 0 }));
const scores = { sleep: 4, motivation: 3, recovery: 5 };
const post = jest.fn();
const state = () => useDailyCheckinStore.getState();

beforeEach(async () => {
  jest.clearAllMocks();
  post.mockReset();
  (createApiClient as jest.Mock).mockReturnValue({ post });
  useAuthStore.setState({ userId: 'a', accessToken: 'token-a', activeRole: 'client', status: 'signedIn' });
  useDailyCheckinStore.setState({ entries: {}, pending: {} });
  await state().persistPending();
});

it('keeps an offline check-in across hydration and sends it once after reconnection', async () => {
  await state().saveToday('a', '2026-11-28', scores);
  post.mockRejectedValueOnce(new Error('offline'));
  await requestDailyCheckinFlush();
  expect(Object.keys(state().pending)).toHaveLength(1);
  const storage = createAuthStateStorage();
  const snapshot = await storage.getItem('trainerpro.mobile.daily-checkin');
  useDailyCheckinStore.setState({ pending: {} });
  await state().persistPending();
  await storage.setItem('trainerpro.mobile.daily-checkin', snapshot!);
  await useDailyCheckinStore.persist.rehydrate();
  post.mockResolvedValue({});
  await requestDailyCheckinFlush();
  expect(post).toHaveBeenLastCalledWith('/clients/me/checkins', { date: '2026-11-28', ...scores });
  expect(state().pending).toEqual({});
});

it('keeps earlier days while a new day is recorded and retries both', async () => {
  await state().saveToday('a', '2026-11-28', scores);
  await state().saveToday('a', '2026-11-29', scores);
  post.mockResolvedValue({});
  await Promise.all([requestDailyCheckinFlush(), requestDailyCheckinFlush()]);
  expect(post.mock.calls.map((call) => call[1].date)).toEqual(['2026-11-28', '2026-11-29']);
  expect(state().pending).toEqual({});
  expect(post.mock.calls.every((call) => call[0] === '/clients/me/checkins')).toBe(true);
});

it('sends only the signed-in client and retains other accounts', async () => {
  await state().saveToday('a', '2026-11-29', scores);
  await state().saveToday('b', '2026-11-29', scores);
  post.mockResolvedValue({});
  await requestDailyCheckinFlush();
  expect(post).toHaveBeenCalledTimes(1);
  expect(Object.values(state().pending).map((entry) => entry.userId)).toEqual(['b']);
  useAuthStore.setState({ userId: 'b', accessToken: 'token-b' });
  await requestDailyCheckinFlush();
  expect(createApiClient).toHaveBeenLastCalledWith(
    expect.objectContaining({ accessToken: 'token-b', activeRole: 'client' }),
  );
  expect(state().pending).toEqual({});
});

it('stops sending when the account changes during a request', async () => {
  await state().saveToday('a', '2026-11-28', scores);
  await state().saveToday('a', '2026-11-29', scores);
  post.mockImplementationOnce(async () => {
    useAuthStore.setState({ userId: 'b', accessToken: 'token-b' });
  });
  await requestDailyCheckinFlush();
  expect(post).toHaveBeenCalledTimes(1);
  expect(Object.values(state().pending).map((entry) => entry.date)).toEqual(['2026-11-29']);
});

it('does not acknowledge a newer answer while an older request is in flight', async () => {
  await state().saveToday('a', '2026-11-29', scores);
  post.mockImplementationOnce(() => state().saveToday('a', '2026-11-29', { ...scores, sleep: 2 }));
  await requestDailyCheckinFlush();
  expect(Object.values(state().pending)[0]?.scores.sleep).toBe(2);
  post.mockResolvedValue({});
  await requestDailyCheckinFlush();
  expect(post.mock.calls[1]?.[1].sleep).toBe(2);
  expect(state().pending).toEqual({});
});

it('keeps unauthorized and rejected submissions pending and never sends as another role', async () => {
  await state().saveToday('a', '2026-11-29', scores);
  post.mockRejectedValue(new Error('unauthorized'));
  await requestDailyCheckinFlush();
  expect(Object.keys(state().pending)).toHaveLength(1);
  useAuthStore.setState({ activeRole: 'coach' });
  await requestDailyCheckinFlush();
  expect(post).toHaveBeenCalledTimes(1);
});

it('does not send until the queue is durable and can retry a storage failure', async () => {
  await state().saveToday('a', '2026-11-29', scores);
  const persist = jest.spyOn(state(), 'persistPending').mockRejectedValue(new Error('storage full'));
  await requestDailyCheckinFlush();
  expect(post).not.toHaveBeenCalled();
  expect(Object.keys(state().pending)).toHaveLength(1);
  persist.mockRestore();
  post.mockResolvedValue({});
  await requestDailyCheckinFlush();
  expect(post).toHaveBeenCalledTimes(1);
  expect(state().pending).toEqual({});
});

it('coalesces store-triggered retries without recursive or duplicate sends', async () => {
  post.mockResolvedValue({});
  const unsubscribe = useDailyCheckinStore.subscribe(() => {
    void requestDailyCheckinFlush();
  });
  try {
    await state().saveToday('a', '2026-11-29', scores);
    await requestDailyCheckinFlush();
    expect(post).toHaveBeenCalledTimes(1);
    expect(state().pending).toEqual({});
  } finally {
    unsubscribe();
  }
});

it('aborts a stalled request and allows reconnection to retry it', async () => {
  jest.useFakeTimers();
  try {
    await state().saveToday('a', '2026-11-29', scores);
    post.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          const options = (createApiClient as jest.Mock).mock.calls.at(-1)![0];
          options.signal.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );
    const run = requestDailyCheckinFlush();
    await jest.advanceTimersByTimeAsync(15_001);
    await run;
    expect(Object.keys(state().pending)).toHaveLength(1);
    post.mockResolvedValue({});
    await requestDailyCheckinFlush();
    expect(state().pending).toEqual({});
  } finally {
    jest.useRealTimers();
  }
});
