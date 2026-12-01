import { IntegrationsService } from '../../src/modules/integrations/integrations.service';

const CONTEXT = { subject: 'client-uid' } as never;

describe('IntegrationsService.disconnect', () => {
  it('deletes activities, metrics and connection inside a single $transaction', async () => {
    const tx = {
      dailyHealthMetric: { deleteMany: jest.fn().mockResolvedValue({ count: 2 }) },
      wearableActivity: { deleteMany: jest.fn().mockResolvedValue({ count: 3 }) },
      wearableConnection: { deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
    };
    const prisma = {
      $transaction: jest.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
      dailyHealthMetric: { deleteMany: jest.fn() },
      wearableActivity: { deleteMany: jest.fn() },
      wearableConnection: { deleteMany: jest.fn() },
    };
    const service = new IntegrationsService(
      { execute: jest.fn().mockResolvedValue({ id: 'client-1' }) } as never,
      prisma as never,
    );

    await expect(service.disconnect(CONTEXT, 'strava')).resolves.toEqual({ status: 'revoked' });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.wearableActivity.deleteMany).toHaveBeenCalledWith({ where: { clientId: 'client-1', source: 'STRAVA' } });
    expect(tx.dailyHealthMetric.deleteMany).toHaveBeenCalledWith({ where: { clientId: 'client-1', source: 'STRAVA' } });
    expect(tx.wearableConnection.deleteMany).toHaveBeenCalledWith({
      where: { clientId: 'client-1', provider: 'STRAVA' },
    });
    expect(prisma.wearableActivity.deleteMany).not.toHaveBeenCalled();
    expect(prisma.dailyHealthMetric.deleteMany).not.toHaveBeenCalled();
    expect(prisma.wearableConnection.deleteMany).not.toHaveBeenCalled();
  });

  it('propagates errors when a delete inside the transaction fails', async () => {
    const tx = {
      dailyHealthMetric: { deleteMany: jest.fn().mockRejectedValue(new Error('db write failure')) },
      wearableActivity: { deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
      wearableConnection: { deleteMany: jest.fn() },
    };
    const prisma = {
      $transaction: jest.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
    };
    const service = new IntegrationsService(
      { execute: jest.fn().mockResolvedValue({ id: 'client-1' }) } as never,
      prisma as never,
    );

    await expect(service.disconnect(CONTEXT, 'garmin')).rejects.toThrow('db write failure');
    expect(tx.wearableConnection.deleteMany).not.toHaveBeenCalled();
  });
});
