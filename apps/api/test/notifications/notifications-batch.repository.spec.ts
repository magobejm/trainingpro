import { NotificationsRepositoryPrisma } from '../../src/modules/notifications/infra/prisma/notifications.repository.prisma';

describe('NotificationsRepositoryPrisma batched cron jobs', () => {
  it('uses SQL aggregations and createMany skipDuplicates across runBatchJobs without N+1 queries', async () => {
    const prisma = {
      $queryRaw: jest
        .fn()
        .mockResolvedValueOnce([
          {
            clientId: 'client-1',
            coachMembershipId: 'coach-1',
            lastCompletedAt: new Date('2026-12-01T00:00:00.000Z'),
            organizationId: 'org-1',
          },
          {
            clientId: 'client-2',
            coachMembershipId: 'coach-1',
            lastCompletedAt: null,
            organizationId: 'org-1',
          },
        ])
        .mockResolvedValueOnce([
          {
            clientId: 'client-3',
            coachMembershipId: 'coach-1',
            completed: 1,
            organizationId: 'org-1',
            total: 4,
          },
        ]),
      client: { findMany: jest.fn() },
      notificationEventLog: {
        create: jest.fn(),
        createMany: jest
          .fn()
          .mockResolvedValueOnce({ count: 2 })
          .mockResolvedValueOnce({ count: 1 })
          .mockResolvedValueOnce({ count: 2 }),
      },
      sessionInstance: {
        findFirst: jest.fn(),
        findMany: jest.fn().mockResolvedValue([
          { clientId: 'client-4', coachMembershipId: 'coach-1', id: 'sess-1', organizationId: 'org-1' },
          { clientId: 'client-5', coachMembershipId: 'coach-2', id: 'sess-2', organizationId: 'org-1' },
        ]),
      },
    };
    const repo = new NotificationsRepositoryPrisma(prisma as never);
    const now = new Date('2026-12-09T10:00:00.000Z');

    const result = await repo.runBatchJobs(now);

    expect(result).toEqual({ createdEvents: 5 });
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(2);
    expect(prisma.client.findMany).not.toHaveBeenCalled();
    expect(prisma.sessionInstance.findFirst).not.toHaveBeenCalled();
    expect(prisma.notificationEventLog.create).not.toHaveBeenCalled();
    expect(prisma.notificationEventLog.createMany).toHaveBeenCalledTimes(3);
    expect(prisma.notificationEventLog.createMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ skipDuplicates: true }),
    );
  });

  it('batch-creates default coach notification preferences with skipDuplicates', async () => {
    const prisma = {
      notificationPreference: {
        createMany: jest.fn().mockResolvedValue({ count: 3 }),
        findMany: jest.fn().mockResolvedValue([]),
        upsert: jest.fn(),
      },
      organizationMember: { findFirst: jest.fn().mockResolvedValue({ id: 'coach-1' }) },
    };
    const repo = new NotificationsRepositoryPrisma(prisma as never);

    await repo.listPreferencesForCoach({ activeRole: 'coach', roles: ['coach'], subject: 'u1' });

    expect(prisma.notificationPreference.createMany).toHaveBeenCalledWith(expect.objectContaining({ skipDuplicates: true }));
    expect(prisma.notificationPreference.upsert).not.toHaveBeenCalled();
  });
});
