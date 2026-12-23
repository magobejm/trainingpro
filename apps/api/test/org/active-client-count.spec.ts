import { OrgMetricsService } from '../../src/modules/org/application/org-metrics.service';
import { OrgAdminRepositoryPrisma } from '../../src/modules/org/infra/prisma/org-admin.repository.prisma';

describe('organization occupancy', () => {
  it('counts the real non-archived clients and writes that count back to the stored counter', async () => {
    const order: string[] = [];
    const tx = {
      $queryRaw: jest.fn(async () => order.push('lock')),
      client: {
        count: jest.fn(async () => {
          order.push('count');
          return 18;
        }),
      },
      organizationSubscription: {
        findUnique: jest.fn().mockResolvedValue({ clientLimit: 20 }),
        updateMany: jest.fn(async () => order.push('update')),
      },
    };
    const prisma = {
      $transaction: jest.fn(async (run: (client: typeof tx) => Promise<unknown>) => run(tx)),
      organizationMember: { findFirst: jest.fn().mockResolvedValue({ organizationId: 'org' }) },
    };

    const result = await new OrgAdminRepositoryPrisma(prisma as never).getOccupancyByAdmin('admin');

    expect(result).toEqual({ activeClientCount: 18, clientLimit: 20, organizationId: 'org' });
    expect(order).toEqual(['lock', 'count', 'update']);
    expect(tx.client.count).toHaveBeenCalledWith({ where: { archivedAt: null, organizationId: 'org' } });
    expect(tx.organizationSubscription.updateMany).toHaveBeenCalledWith({
      where: { organizationId: 'org' },
      data: { activeClientCount: 18 },
    });
  });

  it('returns a zero occupancy when the organization has no subscription', async () => {
    const tx = {
      $queryRaw: jest.fn(),
      client: { count: jest.fn() },
      organizationSubscription: { findUnique: jest.fn().mockResolvedValue(null), updateMany: jest.fn() },
    };
    const prisma = {
      $transaction: jest.fn(async (run: (client: typeof tx) => Promise<unknown>) => run(tx)),
      organizationMember: { findFirst: jest.fn().mockResolvedValue({ organizationId: 'org' }) },
    };

    await expect(new OrgAdminRepositoryPrisma(prisma as never).getOccupancyByAdmin('admin')).resolves.toEqual({
      activeClientCount: 0,
      clientLimit: 0,
      organizationId: 'org',
    });
    expect(tx.client.count).not.toHaveBeenCalled();
    expect(tx.organizationSubscription.updateMany).not.toHaveBeenCalled();
  });
});

describe('daily snapshot reconciliation', () => {
  it('locks the subscription, then stores the real count', async () => {
    const order: string[] = [];
    const tx = {
      $queryRaw: jest.fn(async () => order.push('lock')),
      client: {
        count: jest.fn(async () => {
          order.push('count');
          return 18;
        }),
      },
      organizationSubscription: { updateMany: jest.fn(async () => order.push('update')) },
    };
    const prisma = {
      $executeRaw: jest.fn(async () => 1),
      $transaction: jest.fn(async (run: (client: typeof tx) => Promise<unknown>) => run(tx)),
      organization: { findMany: jest.fn().mockResolvedValue([{ id: 'org' }]) },
    };

    const names = { resolve: jest.fn().mockResolvedValue(null) } as never;
    const result = await new OrgMetricsService(prisma as never, names).recordDailySnapshots(
      new Date('2026-12-23T10:00:00Z'),
    );

    expect(result).toEqual({ recorded: 1 });
    expect(order).toEqual(['lock', 'count', 'update']);
    expect(tx.organizationSubscription.updateMany).toHaveBeenCalledWith({
      where: { organizationId: 'org' },
      data: { activeClientCount: 18 },
    });
    expect(prisma.$executeRaw).toHaveBeenCalledTimes(1);
  });
});
