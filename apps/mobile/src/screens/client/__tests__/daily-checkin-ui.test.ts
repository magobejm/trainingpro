import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MorningCheckinGate } from '../MorningCheckinGate';
import { DailyCheckinSyncNotice } from '../DailyCheckinSyncNotice';
import { useAuthStore } from '../../../store/auth.store';
import { useDailyCheckinStore } from '../../../store/daily-checkin.store';
import { requestDailyCheckinFlush } from '../../../data/offline/daily-checkin-sync';
import { useClientThreadQuery, useSendChatMessageMutation } from '../../../data/hooks/useChat';
import { showToast } from '../../../shell/client/feedback';

const mockButtons: Array<() => void> = [];
// Server rendering otherwise reads Zustand's initial snapshot rather than the test's current state.
jest.mock('../../../store/auth.store', () => {
  const actual = jest.requireActual<typeof import('../../../store/auth.store')>('../../../store/auth.store');
  const store = actual.useAuthStore;
  return {
    useAuthStore: Object.assign(
      (select: (state: ReturnType<typeof store.getState>) => unknown) => select(store.getState()),
      store,
    ),
  };
});
jest.mock('../../../store/daily-checkin.store', () => {
  const actual = jest.requireActual<typeof import('../../../store/daily-checkin.store')>(
    '../../../store/daily-checkin.store',
  );
  const store = actual.useDailyCheckinStore;
  return {
    useDailyCheckinStore: Object.assign(
      (select: (state: ReturnType<typeof store.getState>) => unknown) => select(store.getState()),
      store,
    ),
  };
});
let mockSubmit: (scores: { sleep: number; motivation: number; recovery: number }) => Promise<void>;
jest.mock('../MorningCheckinModal', () => ({
  MorningCheckinModal: (props: { onSubmit: typeof mockSubmit }) => {
    mockSubmit = props.onSubmit;
    return null;
  },
}));
jest.mock('../../../data/hooks/useDailyCheckinSync', () => ({ useDailyCheckinSync: jest.fn() }));
jest.mock('../../../data/offline/daily-checkin-sync', () => ({ requestDailyCheckinFlush: jest.fn(async () => undefined) }));
jest.mock('../../../data/hooks/useChat', () => ({ useClientThreadQuery: jest.fn(), useSendChatMessageMutation: jest.fn() }));
jest.mock('../../../shell/client/feedback', () => ({ showToast: jest.fn(), showError: jest.fn() }));
jest.mock('../useTodayKey', () => ({ useTodayKey: () => '2026-11-29' }));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count: number }) => (options ? `${key}:${options.count}` : key),
  }),
}));
jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({ children }: { children?: React.ReactNode }) => react.createElement('div', null, children);
  return {
    View: element,
    Text: element,
    StyleSheet: { create: (styles: unknown) => styles },
    Pressable: (props: { children?: React.ReactNode; onPress: () => void }) => {
      mockButtons.push(props.onPress);
      return react.createElement('button', null, props.children);
    },
  };
});

beforeEach(async () => {
  jest.clearAllMocks();
  mockButtons.length = 0;
  useAuthStore.setState({ userId: 'a', accessToken: 'token-a', status: 'signedIn', activeRole: 'client' });
  useDailyCheckinStore.setState({ entries: {}, pending: {} });
  await useDailyCheckinStore.getState().persistPending();
});

it('queues a submitted check-in without loading or sending anything to chat', async () => {
  renderToStaticMarkup(React.createElement(MorningCheckinGate));
  await mockSubmit({ sleep: 4, motivation: 3, recovery: 5 });
  expect(Object.keys(useDailyCheckinStore.getState().pending)).toHaveLength(1);
  expect(showToast).toHaveBeenCalledWith('mobile.client.checkin.pending');
  expect(showToast).not.toHaveBeenCalledWith('mobile.client.checkin.saved');
  expect(useClientThreadQuery).not.toHaveBeenCalled();
  expect(useSendChatMessageMutation).not.toHaveBeenCalled();
});

it('shows only this account’s pending check-ins and offers a retry', async () => {
  await useDailyCheckinStore.getState().saveToday('a', '2026-11-29', { sleep: 4, motivation: 3, recovery: 5 });
  await useDailyCheckinStore.getState().saveToday('b', '2026-11-29', { sleep: 4, motivation: 3, recovery: 5 });
  expect(renderToStaticMarkup(React.createElement(DailyCheckinSyncNotice))).toContain(
    'mobile.client.checkin.pendingCount:1',
  );
  mockButtons[0]!();
  expect(requestDailyCheckinFlush).toHaveBeenCalledTimes(1);
});

it('shows no pending notice after the server acknowledges the check-in', async () => {
  const store = useDailyCheckinStore.getState();
  await store.saveToday('a', '2026-11-29', { sleep: 4, motivation: 3, recovery: 5 });
  const [key, entry] = Object.entries(useDailyCheckinStore.getState().pending)[0]!;
  await store.acknowledge(key, entry);
  expect(renderToStaticMarkup(React.createElement(DailyCheckinSyncNotice))).toBe('');
});
