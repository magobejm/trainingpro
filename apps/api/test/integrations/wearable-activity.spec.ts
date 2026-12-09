import { IntegrationsService } from '../../src/modules/integrations/integrations.service';

function setupIntegrationsTest() {
  const getMe = { execute: jest.fn().mockResolvedValue({ id: 'client-1' }) };
  const prisma = {
    $queryRaw: jest.fn().mockResolvedValue([]),
    clientMeasurement: {
      create: jest.fn().mockResolvedValue({}),
      findFirst: jest.fn().mockResolvedValue(null),
      update: jest.fn().mockResolvedValue({}),
    },
    dailyHealthMetric: { upsert: jest.fn().mockResolvedValue({}) },
    wearableActivity: {
      createMany: jest.fn().mockResolvedValue({ count: 0 }),
      upsert: jest.fn().mockResolvedValue({}),
    },
    wearableConnection: { findMany: jest.fn().mockResolvedValue([]) },
  };
  return { getMe, prisma, service: new IntegrationsService(getMe as never, prisma as never) };
}

describe('IntegrationsService WearableActivity tenant scoping', () => {
  it('scopes saveActivities upsert by clientId, source, and externalId', async () => {
    const { prisma, service } = setupIntegrationsTest();
    await service.saveActivities({ activeRole: 'client', roles: ['client'], subject: 'u1' }, 'GARMIN', [
      {
        durationS: 1800,
        externalId: 'shared-ext-123',
        sportType: 'Running',
        startAt: '2026-12-01T10:00:00.000Z',
      },
    ]);

    expect(prisma.wearableActivity.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          clientId_source_externalId: {
            clientId: 'client-1',
            externalId: 'shared-ext-123',
            source: 'GARMIN',
          },
        },
      }),
    );
  });

  it('batches exportPendingStrava using createMany skipDuplicates scoped by clientId and source', async () => {
    const { prisma, service } = setupIntegrationsTest();
    prisma.wearableConnection.findMany.mockResolvedValue([{ clientId: 'client-1' }]);
    prisma.$queryRaw.mockResolvedValue([
      {
        clientId: 'client-1',
        finishedAt: new Date('2026-12-01T11:00:00.000Z'),
        id: 'session-1',
        performedDurationSeconds: 2400,
        startedAt: new Date('2026-12-01T10:20:00.000Z'),
      },
    ]);
    prisma.wearableActivity.createMany.mockResolvedValue({ count: 1 });

    const exported = await service.exportPendingStrava();

    expect(exported).toBe(1);
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(prisma.wearableActivity.createMany).toHaveBeenCalledWith({
      data: [
        {
          clientId: 'client-1',
          durationS: 2400,
          externalId: 'session:session-1',
          source: 'STRAVA',
          sportType: 'WeightTraining',
          startAt: new Date('2026-12-01T10:20:00.000Z'),
        },
      ],
      skipDuplicates: true,
    });
  });
});

describe('IntegrationsService wearable weight recording', () => {
  it('skips creating wearable weight when a manual measurement exists with null or custom notes', async () => {
    const { prisma, service } = setupIntegrationsTest();
    prisma.clientMeasurement.findFirst.mockResolvedValueOnce({ id: 'manual-null-notes' });

    await service.saveDaily({ activeRole: 'client', roles: ['client'], subject: 'u1' }, 'GARMIN', [
      { date: '2026-12-01', weightKg: 72.4 },
    ]);

    expect(prisma.clientMeasurement.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: [{ notes: null }, { notes: { not: 'wearable' } }],
          clientId: 'client-1',
        }),
      }),
    );
    expect(prisma.clientMeasurement.create).not.toHaveBeenCalled();
    expect(prisma.clientMeasurement.update).not.toHaveBeenCalled();
  });

  it('updates existing wearable measurement for the same day and creates when absent', async () => {
    const { prisma, service } = setupIntegrationsTest();
    prisma.clientMeasurement.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'wearable-1' });

    await service.saveDaily({ activeRole: 'client', roles: ['client'], subject: 'u1' }, 'GARMIN', [
      { date: '2026-12-01', weightKg: 72.1 },
    ]);
    expect(prisma.clientMeasurement.update).toHaveBeenCalledWith({
      data: { weightKg: 72.1 },
      where: { id: 'wearable-1' },
    });
    expect(prisma.clientMeasurement.create).not.toHaveBeenCalled();

    prisma.clientMeasurement.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    await service.saveDaily({ activeRole: 'client', roles: ['client'], subject: 'u1' }, 'GARMIN', [
      { date: '2026-12-02', weightKg: 71.9 },
    ]);
    expect(prisma.clientMeasurement.create).toHaveBeenCalledWith({
      data: {
        clientId: 'client-1',
        measuredAt: new Date('2026-12-02T00:00:00.000Z'),
        notes: 'wearable',
        recordedBy: 'client',
        weightKg: 71.9,
      },
    });
  });
});
