// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { ChatScreen } from './ChatScreen';

const setClient = vi.fn();
const listState = {
  clientId: '',
  fromProfile: false,
};

vi.mock('react-i18next', async () => {
  const actual = await vi.importActual<typeof import('react-i18next')>('react-i18next');
  return {
    ...actual,
    useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'es' } }),
  };
});

vi.mock('../../data/hooks/useClientsQuery', () => ({
  useClientsQuery: () => ({
    data: [
      {
        email: 'cinco@example.com',
        firstName: 'Cliente',
        id: 'cinco',
        lastName: 'Cinco',
        objective: 'Ganancia de masa muscular',
        trainingPlanId: 'plan-1',
      },
      {
        email: 'diez@example.com',
        firstName: 'Cliente',
        id: 'diez',
        lastName: 'Diez',
        objective: 'Recomposicion corporal',
        trainingPlanId: null,
      },
    ],
    error: null,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  }),
}));

const chatMocks = {
  inbox: {
    data: [
      {
        avatarUrl: 'https://example.com/cinco.jpg',
        clientId: 'cinco',
        email: 'cinco@example.com',
        lastMessageAt: '2026-12-18T06:36:12.858Z',
        lastMessagePreview: 'He movido "Pata" a hoy.',
        name: 'Cliente Cinco',
        unread: true,
      },
      {
        avatarUrl: null,
        clientId: 'diez',
        email: 'diez@example.com',
        lastMessageAt: '2026-11-22T18:49:15.053Z',
        lastMessagePreview: 'RPE de la sesión registrado: 7.5/10 (Muy duro).',
        name: 'Cliente Diez',
        unread: false,
      },
      {
        avatarUrl: null,
        clientId: 'qa-a',
        email: 'qa.a@example.com',
        lastMessageAt: null,
        lastMessagePreview: null,
        name: 'Cliente QA',
        unread: false,
      },
      {
        avatarUrl: null,
        clientId: 'qa-b',
        email: 'qa.b@example.com',
        lastMessageAt: null,
        lastMessagePreview: null,
        name: 'Cliente QA',
        unread: false,
      },
    ] as Array<Record<string, unknown>> | undefined,
    error: null,
    isError: false,
    isLoading: false,
    isPlaceholderData: false,
    refetch: vi.fn(),
  },
};

vi.mock('../../data/hooks/useChat', () => ({
  useChatMessagesQuery: (threadId: string) => ({
    data: threadId ? [{ id: 'm1', text: 'Hola desde el hilo' }] : [],
    error: null,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  }),
  useCoachChatInboxQuery: () => chatMocks.inbox,
  useCoachThreadQuery: (clientId: string) => ({
    data: clientId ? { id: `thread-${clientId}` } : undefined,
    error: null,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  }),
  useSendChatMessageMutation: () => ({ isPending: false, mutateAsync: vi.fn() }),
}));

vi.mock('../../data/hooks/useChatPresence', () => ({
  formatPresenceLabel: () => null,
}));

vi.mock('../../layout/useListContext', () => ({
  reviveClientId: (stored: { clientId: string } | null, initial: { clientId: string }) => stored ?? initial,
  useListContext: () => [listState, setClient],
  useRouteClient: () => undefined,
}));

vi.mock('../../layout/menu-client-context', () => ({
  useMenuEpoch: () => 0,
}));

vi.mock('../../features/chat/ChatHistoryPanel', () => ({
  ChatHistoryPanel: () => null,
}));

vi.mock('../../features/chat/AttachmentsPicker', () => ({
  AttachmentsPicker: () => null,
}));

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => {
  cleanup();
  listState.clientId = '';
  listState.fromProfile = false;
  setClient.mockReset();
  chatMocks.inbox = {
    ...chatMocks.inbox,
    data: [
      {
        avatarUrl: 'https://example.com/cinco.jpg',
        clientId: 'cinco',
        email: 'cinco@example.com',
        lastMessageAt: '2026-12-18T06:36:12.858Z',
        lastMessagePreview: 'He movido "Pata" a hoy.',
        name: 'Cliente Cinco',
        unread: true,
      },
      {
        avatarUrl: null,
        clientId: 'diez',
        email: 'diez@example.com',
        lastMessageAt: '2026-11-22T18:49:15.053Z',
        lastMessagePreview: 'RPE de la sesión registrado: 7.5/10 (Muy duro).',
        name: 'Cliente Diez',
        unread: false,
      },
      {
        avatarUrl: null,
        clientId: 'qa-a',
        email: 'qa.a@example.com',
        lastMessageAt: null,
        lastMessagePreview: null,
        name: 'Cliente QA',
        unread: false,
      },
      {
        avatarUrl: null,
        clientId: 'qa-b',
        email: 'qa.b@example.com',
        lastMessageAt: null,
        lastMessagePreview: null,
        name: 'Cliente QA',
        unread: false,
      },
    ],
    isError: false,
    isLoading: false,
    isPlaceholderData: false,
  };
});

describe('ChatScreen inbox', () => {
  it('shows last message, time and unread, and hides objective, email and plan', () => {
    render(
      <MemoryRouter>
        <ChatScreen />
      </MemoryRouter>,
    );

    expect(screen.getByText('He movido "Pata" a hoy.')).toBeTruthy();
    expect(screen.getByText('RPE de la sesión registrado: 7.5/10 (Muy duro).')).toBeTruthy();
    expect(screen.getByText('coach.chat.unread')).toBeTruthy();
    expect(screen.getByText('coach.chat.retention.title')).toBeTruthy();
    expect(screen.queryByText('cinco@example.com')).toBeNull();
    expect(screen.queryByText('Ganancia de masa muscular')).toBeNull();
    expect(screen.queryByText('coach.clients.card.planAssigned')).toBeNull();
  });

  it('does not open a conversation until a row is chosen', () => {
    render(
      <MemoryRouter>
        <ChatScreen />
      </MemoryRouter>,
    );

    expect(screen.getByText('coach.chat.pickConversation')).toBeTruthy();
    expect(screen.queryByPlaceholderText('coach.chat.placeholder')).toBeNull();
  });

  it('opens the selected conversation from a row', () => {
    render(
      <MemoryRouter>
        <ChatScreen />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText('Cliente Diez'));
    expect(setClient).toHaveBeenCalled();
  });

  it('opens the client conversation when Chat starts from the profile', () => {
    listState.clientId = 'cinco';
    listState.fromProfile = true;
    render(
      <MemoryRouter>
        <ChatScreen />
      </MemoryRouter>,
    );

    expect(screen.getByPlaceholderText('coach.chat.placeholder')).toBeTruthy();
    expect(screen.getAllByText('Cliente Cinco').length).toBeGreaterThan(0);
  });

  it('shows the client photo in the list and header, and initials when there is no photo', () => {
    listState.clientId = 'cinco';
    render(
      <MemoryRouter>
        <ChatScreen />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('img', { name: 'Cliente Cinco' }).length).toBeGreaterThan(0);
    expect(screen.getByText('CD')).toBeTruthy();
    expect(screen.queryByText('diez@example.com')).toBeNull();
    expect(screen.getByText('qa.a@example.com')).toBeTruthy();
    expect(screen.getByText('qa.b@example.com')).toBeTruthy();
  });

  it('shows provisional client names and keeps composer visible while inbox loads (#272)', () => {
    chatMocks.inbox = {
      ...chatMocks.inbox,
      data: undefined,
      isLoading: true,
      isPlaceholderData: true,
    };
    listState.clientId = 'cinco';
    render(
      <MemoryRouter>
        <ChatScreen />
      </MemoryRouter>,
    );

    expect(screen.getAllByText('Cliente Cinco').length).toBeGreaterThan(0);
    expect(screen.getByText('Cliente Diez')).toBeTruthy();
    expect(screen.getByText('coach.chat.syncingInbox')).toBeTruthy();
    expect(screen.getByPlaceholderText('coach.chat.placeholder')).toBeTruthy();
  });
});
