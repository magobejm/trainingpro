import { ForbiddenException } from '@nestjs/common';
import type { AuthContext } from '../../src/common/auth-context/auth-context';
import { ChatMessagePolicy } from '../../src/modules/chat/domain/policies/chat-message.policy';
import { ChatRepositoryPrisma } from '../../src/modules/chat/infra/prisma/chat.repository.prisma';
import { UpdateChatPresencePreferenceDto } from '../../src/modules/chat/presentation/dto/update-chat-presence-preference.dto';

const clientCtx: AuthContext = {
  activeRole: 'client',
  email: 'ana@example.com',
  roles: ['client'],
  subject: 'sub-client-1',
};

const coachCtx: AuthContext = {
  activeRole: 'coach',
  email: 'coach@example.com',
  roles: ['coach'],
  subject: 'sub-coach-1',
};

function setupChatRepository(coachNameResolver?: { resolve: jest.Mock }) {
  const threadRow = {
    archivedAt: null,
    clientId: 'client-1',
    coachLastReadAt: null,
    coachMembershipId: 'coach-1',
    createdAt: new Date('2026-12-01T10:00:00.000Z'),
    id: 'thread-1',
    organizationId: 'org-1',
    updatedAt: new Date('2026-12-09T10:00:00.000Z'),
  };
  const prisma = {
    chatThread: { upsert: jest.fn().mockResolvedValue(threadRow) },
    client: {
      findFirst: jest.fn(),
      update: jest.fn().mockImplementation(async ({ data }) => ({ ...data })),
    },
    organizationMember: {
      findFirst: jest.fn(),
      update: jest.fn().mockImplementation(async ({ data }) => ({ ...data })),
    },
  };
  const repo = new ChatRepositoryPrisma(
    new ChatMessagePolicy(),
    prisma as never,
    { sign: (path: string) => path } as never,
    {} as never,
    undefined,
    coachNameResolver as never,
  );
  return { prisma, repo };
}

describe('ChatRepositoryPrisma bidirectional presence', () => {
  it('returns coach presence to client and redacts when coach hides online status', async () => {
    const { prisma, repo } = setupChatRepository();
    const recent = new Date(Date.now() - 20_000);
    prisma.client.findFirst.mockResolvedValueOnce({
      coachMembership: { lastActiveAt: recent, showOnlineStatus: true },
      coachMembershipId: 'coach-1',
      id: 'client-1',
      organizationId: 'org-1',
      showOnlineStatus: true,
    });

    const onlineThread = await repo.resolveThread(clientCtx, {});
    expect(onlineThread.peerPresence).toEqual({ lastActiveAt: recent.toISOString(), status: 'online' });
    expect(onlineThread.coachPresence).toEqual(onlineThread.peerPresence);

    prisma.client.findFirst.mockResolvedValueOnce({
      coachMembership: { lastActiveAt: recent, showOnlineStatus: false },
      coachMembershipId: 'coach-1',
      id: 'client-1',
      organizationId: 'org-1',
      showOnlineStatus: true,
    });

    const hiddenThread = await repo.resolveThread(clientCtx, {});
    expect(hiddenThread.peerPresence).toEqual({ lastActiveAt: null, status: 'offline' });
    expect(hiddenThread.coachPresence).toEqual({ lastActiveAt: null, status: 'offline' });
  });

  it('returns scoped client presence to coach and blocks cross-tenant access', async () => {
    const { prisma, repo } = setupChatRepository();
    const old = new Date(Date.now() - 10 * 60_000);
    prisma.organizationMember.findFirst.mockResolvedValue({ id: 'coach-1', showOnlineStatus: true });
    prisma.client.findFirst.mockResolvedValueOnce({
      coachMembershipId: 'coach-1',
      id: 'client-1',
      lastActiveAt: old,
      organizationId: 'org-1',
      showOnlineStatus: true,
    });

    const thread = await repo.resolveThread(coachCtx, { clientId: 'client-1' });
    expect(prisma.client.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { archivedAt: null, coachMembershipId: 'coach-1', id: 'client-1' } }),
    );
    expect(thread.peerPresence).toEqual({ lastActiveAt: old.toISOString(), status: 'offline' });
    expect(thread.coachPresence).toBeUndefined();

    prisma.client.findFirst.mockResolvedValueOnce(null);
    await expect(repo.resolveThread(coachCtx, { clientId: 'client-other-coach' })).rejects.toThrow(ForbiddenException);
  });

  it('records heartbeat and reads/updates privacy preference for both coach and client', async () => {
    const { prisma, repo } = setupChatRepository();
    const now = new Date('2026-12-09T10:00:00.000Z');
    prisma.organizationMember.findFirst.mockResolvedValue({ id: 'coach-1', showOnlineStatus: false });
    prisma.client.findFirst.mockResolvedValue({
      coachMembership: { lastActiveAt: null, showOnlineStatus: true },
      coachMembershipId: 'coach-1',
      id: 'client-1',
      organizationId: 'org-1',
      showOnlineStatus: true,
    });

    await repo.recordPresenceHeartbeat(coachCtx, now);
    expect(prisma.organizationMember.update).toHaveBeenCalledWith({
      data: { lastActiveAt: now },
      where: { id: 'coach-1' },
    });

    await repo.recordPresenceHeartbeat(clientCtx, now);
    expect(prisma.client.update).toHaveBeenCalledWith({
      data: { lastActiveAt: now },
      where: { id: 'client-1' },
    });

    await expect(repo.getPresencePreference(coachCtx)).resolves.toEqual({ showOnlineStatus: false });
    await expect(repo.setPresencePreference(clientCtx, false)).resolves.toEqual({ showOnlineStatus: false });
    expect(UpdateChatPresencePreferenceDto.schema.parse({ showOnlineStatus: false })).toEqual({
      showOnlineStatus: false,
    });
  });
});

describe('ChatRepositoryPrisma peerName', () => {
  it('returns peerName for client via resolver or email fallback and client full name for coach', async () => {
    const coachNameResolver = { resolve: jest.fn().mockResolvedValue('Laura Pérez') };
    const { prisma, repo } = setupChatRepository(coachNameResolver);
    prisma.client.findFirst.mockResolvedValueOnce({
      coachMembership: {
        lastActiveAt: null,
        showOnlineStatus: true,
        user: { email: 'coach@example.com', supabaseUid: 'coach-uid-1' },
      },
      coachMembershipId: 'coach-1',
      id: 'client-1',
      organizationId: 'org-1',
      showOnlineStatus: true,
    });

    const clientThread = await repo.resolveThread(clientCtx, {});
    expect(coachNameResolver.resolve).toHaveBeenCalledWith({ email: 'coach@example.com', supabaseUid: 'coach-uid-1' });
    expect(clientThread.peerName).toBe('Laura Pérez');

    const fallbackSetup = setupChatRepository();
    fallbackSetup.prisma.client.findFirst.mockResolvedValueOnce({
      coachMembership: {
        lastActiveAt: null,
        showOnlineStatus: true,
        user: { email: 'coach.fallback@example.com', supabaseUid: 'coach-uid-2' },
      },
      coachMembershipId: 'coach-1',
      id: 'client-1',
      organizationId: 'org-1',
      showOnlineStatus: true,
    });
    const fallbackThread = await fallbackSetup.repo.resolveThread(clientCtx, {});
    expect(fallbackThread.peerName).toBe('coach.fallback@example.com');

    prisma.organizationMember.findFirst.mockResolvedValue({ id: 'coach-1', showOnlineStatus: true });
    prisma.client.findFirst.mockResolvedValueOnce({
      coachMembershipId: 'coach-1',
      email: 'ana@example.com',
      firstName: 'Ana',
      id: 'client-1',
      lastActiveAt: null,
      lastName: 'QA',
      organizationId: 'org-1',
      showOnlineStatus: true,
    });
    const coachThread = await repo.resolveThread(coachCtx, { clientId: 'client-1' });
    expect(coachThread.peerName).toBe('Ana QA');
  });
});
