import { createAuthStateStorage } from '../../data/auth-storage';
import { migrateDailyCheckinQueue } from '../../data/offline/daily-checkin-queue';
import { useDailyCheckinStore } from '../daily-checkin.store';

jest.mock('../../data/auth-storage', () => {
  const entries = new Map<string, string>();
  const storage = {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: jest.fn(async (key: string, value: string) => {
      entries.set(key, value);
    }),
    removeItem: (key: string) => {
      entries.delete(key);
    },
  };
  return { createAuthStateStorage: () => storage };
});

const scores = { sleep: 4, motivation: 3, recovery: 5 };
const storage = createAuthStateStorage();
const write = storage.setItem as jest.Mock;
const state = () => useDailyCheckinStore.getState();

beforeEach(async () => {
  useDailyCheckinStore.setState({ entries: {}, pending: {} });
  await state().persistPending();
});

it('reports storage failures and retains the answer for a later durable retry', async () => {
  write.mockRejectedValueOnce(new Error('storage full'));
  await expect(state().saveToday('a', '2026-11-29', scores)).rejects.toThrow('storage full');
  expect(Object.values(state().pending)).toEqual([{ userId: 'a', date: '2026-11-29', scores }]);
  await state().persistPending();
  const saved = JSON.parse((await storage.getItem('trainerpro.mobile.daily-checkin'))!);
  expect(Object.values(saved.state.pending)).toEqual([{ userId: 'a', date: '2026-11-29', scores }]);
});

it('migrates identified legacy answers for retry without sending skipped check-ins', () => {
  const migrated = migrateDailyCheckinQueue({
    entries: {
      a: { date: '2026-11-29', scores },
      b: { date: '2026-11-29', scores: null },
    },
  });
  expect(Object.values(migrated.pending)).toEqual([{ userId: 'a', date: '2026-11-29', scores }]);
  expect(migrated.entries.b?.scores).toBeNull();
  expect(migrateDailyCheckinQueue({ lastPromptDate: '2026-11-29', scores }).pending).toEqual({});
});

it('retains queued answers when another user skips the following day', async () => {
  await state().saveToday('a', '2026-11-28', scores);
  state().dismissToday('b', '2026-11-29');
  await state().persistPending();
  expect(Object.values(state().pending)).toEqual([{ userId: 'a', date: '2026-11-28', scores }]);
});
