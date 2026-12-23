import { NotificationsRepositoryPrisma } from '../../src/modules/notifications/infra/prisma/notifications.repository.prisma';

describe('NotificationsRepositoryPrisma event inbox', () => {
  it('lists the coach events newest first with payload ids and a next cursor', async () => {
    const prisma = {
      notificationEventLog: {
        findMany: jest.fn().mockResolvedValue([
          eventRow({
            createdAt: new Date('2026-12-22T10:00:00.000Z'),
            id: 'evt-2',
            payloadJson: { sessionId: 'sess-1' },
            topic: 'SESSION_COMPLETED',
          }),
          eventRow({
            createdAt: new Date('2026-12-21T10:00:00.000Z'),
            id: 'evt-1',
            payloadJson: { incidentId: 'inc-1' },
            topic: 'INCIDENT_CRITICAL',
          }),
        ]),
      },
      organizationMember: { findFirst: jest.fn().mockResolvedValue({ id: 'coach-1' }) },
    };
    const repo = new NotificationsRepositoryPrisma(prisma as never);

    const page = await repo.listEventsForCoach({ activeRole: 'coach', roles: ['coach'], subject: 'u1' }, { limit: 1 });

    expect(prisma.notificationEventLog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 2,
        where: { coachMembershipId: 'coach-1' },
      }),
    );
    expect(page.items).toEqual([
      {
        clientId: 'client-1',
        clientName: 'Ana Lopez',
        createdAt: '2026-12-22T10:00:00.000Z',
        id: 'evt-2',
        incidentId: null,
        sessionId: 'sess-1',
        topic: 'SESSION_COMPLETED',
      },
    ]);
    expect(page.nextCursor).toEqual(expect.any(String));
  });
});

function eventRow(input: { createdAt: Date; id: string; payloadJson: Record<string, unknown>; topic: string }) {
  return {
    client: { firstName: 'Ana', lastName: 'Lopez' },
    clientId: 'client-1',
    createdAt: input.createdAt,
    id: input.id,
    payloadJson: input.payloadJson,
    topic: input.topic,
  };
}
