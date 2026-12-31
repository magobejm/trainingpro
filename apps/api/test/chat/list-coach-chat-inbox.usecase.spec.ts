import { ForbiddenException } from '@nestjs/common';
import type { AuthContext } from '../../src/common/auth-context/auth-context';
import { ListCoachChatInboxUseCase } from '../../src/modules/chat/application/use-cases/list-coach-chat-inbox.usecase';

const coach: AuthContext = {
  activeRole: 'coach',
  email: 'coach@fitcoach.local',
  roles: ['coach'],
  subject: 'coach-1',
};

const client: AuthContext = {
  activeRole: 'client',
  email: 'client@fitcoach.local',
  roles: ['client'],
  subject: 'client-1',
};

describe('ListCoachChatInboxUseCase', () => {
  const repository = {
    listCoachInbox: jest.fn(),
  };
  const useCase = new ListCoachChatInboxUseCase(repository as never);

  beforeEach(() => {
    repository.listCoachInbox.mockReset();
  });

  it('returns last message, time and unread for each coach conversation', async () => {
    const inbox = [
      {
        clientId: 'client-cinco',
        lastMessageAt: '2026-12-18T06:36:12.858Z',
        lastMessagePreview: 'He movido "Pata" a hoy.',
        name: 'Cliente Cinco',
        unread: true,
      },
    ];
    repository.listCoachInbox.mockResolvedValue(inbox);

    await expect(useCase.execute(coach)).resolves.toEqual(inbox);
    expect(repository.listCoachInbox).toHaveBeenCalledWith(coach);
  });

  it('rejects a client who asks for the coach inbox', async () => {
    await expect(useCase.execute(client)).rejects.toBeInstanceOf(ForbiddenException);
    expect(repository.listCoachInbox).not.toHaveBeenCalled();
  });
});
