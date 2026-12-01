import { NotificationDispatchRepositoryPrisma } from '../../src/modules/notifications/infra/prisma/notification-dispatch.repository';

describe('NotificationDispatchRepositoryPrisma.fanOut', () => {
  const now = new Date('2026-12-01T12:00:00.000Z');

  it('returns 0 when no unprocessed events exist', async () => {
    const tx = {
      notificationEventLog: { findMany: jest.fn().mockResolvedValue([]), updateMany: jest.fn() },
    };
    const prisma = {
      $transaction: jest.fn(async (fn: (client: typeof tx) => Promise<number>) => fn(tx)),
    };
    const repo = new NotificationDispatchRepositoryPrisma(prisma as never);

    await expect(repo.fanOut(now)).resolves.toBe(0);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.notificationEventLog.updateMany).not.toHaveBeenCalled();
  });

  it('creates deliveries and marks events processed within a single $transaction', async () => {
    const tx = {
      notificationDelivery: { createMany: jest.fn().mockResolvedValue({ count: 1 }) },
      notificationDeviceToken: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            { clientId: 'c1', id: 'tok-1', isActive: true, membershipId: null, role: 'CLIENT', token: 'ExpoPushToken[x]' },
          ]),
      },
      notificationEventLog: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            { clientId: 'c1', coachMembershipId: null, id: 'ev-1', organizationId: 'org-1', topic: 'CLIENT_REMINDER' },
          ]),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      notificationPreference: { findMany: jest.fn().mockResolvedValue([]) },
    };
    const prisma = {
      $transaction: jest.fn(async (fn: (client: typeof tx) => Promise<number>) => fn(tx)),
    };
    const repo = new NotificationDispatchRepositoryPrisma(prisma as never);

    await expect(repo.fanOut(now)).resolves.toBe(1);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.notificationDelivery.createMany).toHaveBeenCalledTimes(1);
    expect(tx.notificationEventLog.updateMany).toHaveBeenCalledWith({
      data: { processedAt: now },
      where: { id: { in: ['ev-1'] }, processedAt: null },
    });
  });

  it('rolls back / rejects if marking events processed fails after inserting deliveries', async () => {
    const tx = {
      notificationDelivery: { createMany: jest.fn().mockResolvedValue({ count: 1 }) },
      notificationDeviceToken: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            { clientId: 'c1', id: 'tok-1', isActive: true, membershipId: null, role: 'CLIENT', token: 'ExpoPushToken[x]' },
          ]),
      },
      notificationEventLog: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            { clientId: 'c1', coachMembershipId: null, id: 'ev-1', organizationId: 'org-1', topic: 'CLIENT_REMINDER' },
          ]),
        updateMany: jest.fn().mockRejectedValue(new Error('tx update failed')),
      },
      notificationPreference: { findMany: jest.fn().mockResolvedValue([]) },
    };
    const prisma = {
      $transaction: jest.fn(async (fn: (client: typeof tx) => Promise<number>) => fn(tx)),
    };
    const repo = new NotificationDispatchRepositoryPrisma(prisma as never);

    await expect(repo.fanOut(now)).rejects.toThrow('tx update failed');
  });
});
