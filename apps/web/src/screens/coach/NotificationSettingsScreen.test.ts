import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  events: [
    {
      clientId: 'client-1',
      clientName: 'Ana Lopez',
      createdAt: '2026-12-22T10:00:00.000Z',
      id: 'evt-1',
      incidentId: null,
      sessionId: 'sess-1',
      topic: 'SESSION_COMPLETED',
    },
  ],
}));

vi.mock('../../data/hooks/useNotificationPreferences', () => ({
  useNotificationPreferencesQuery: () => ({
    data: [{ coachMembershipId: 'coach-1', enabled: true, topic: 'SESSION_COMPLETED' }],
    error: null,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  }),
  useSetNotificationPreferenceMutation: () => ({ isPending: false, mutate: vi.fn() }),
}));
vi.mock('../../data/hooks/useNotificationEvents', () => ({
  useNotificationEventsQuery: () => ({
    data: { data: state.events, nextCursor: null },
    error: null,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  }),
}));
vi.mock('../../data/hooks/useChatPresence', () => ({
  useChatPresencePreferenceQuery: () => ({ data: { showOnlineStatus: true }, isLoading: false }),
  useSetChatPresencePreferenceMutation: () => ({ isPending: false, mutate: vi.fn() }),
}));
vi.mock('../../layout/useShellRouter', () => ({
  useShellRouter: () => ({ goTo: vi.fn() }),
}));
vi.mock('react-router', () => ({
  useNavigate: () => vi.fn(),
}));

import i18n from '../../i18n';
import { NotificationSettingsScreen } from './NotificationSettingsScreen';

describe('NotificationSettingsScreen inbox', () => {
  it('opens on recent notices and keeps preferences on another tab', () => {
    const html = renderToStaticMarkup(React.createElement(NotificationSettingsScreen));
    expect(html).toContain(i18n.t('coach.notifications.tab.inbox'));
    expect(html).toContain(i18n.t('coach.notifications.tab.preferences'));
    expect(html).toContain('Ana Lopez');
    expect(html).toContain(i18n.t('coach.notifications.topic.session_completed'));
    expect(html).not.toContain(i18n.t('coach.notifications.on'));
    expect(html).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });
});
