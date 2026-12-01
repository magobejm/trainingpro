import { IntegrationsService } from '../../src/modules/integrations/integrations.service';

describe('IntegrationsService WearableActivity tenant scoping', () => {
  const getMe = { execute: jest.fn() };
  const prisma = {
    sessionInstance: { findMany: jest.fn() },
    wearableActivity: {
      create: jest.fn(),
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    wearableConnection: { findMany: jest.fn() },
  };
  let service: IntegrationsService;

  beforeEach(() => {
    getMe.execute.mockReset().mockResolvedValue({ id: 'client-1' });
    prisma.wearableActivity.upsert.mockReset().mockResolvedValue({});
    prisma.wearableActivity.findUnique.mockReset().mockResolvedValue(null);
    prisma.wearableActivity.create.mockReset().mockResolvedValue({});
    prisma.wearableConnection.findMany.mockReset().mockResolvedValue([]);
    prisma.sessionInstance.findMany.mockReset().mockResolvedValue([]);
    service = new IntegrationsService(getMe as never, prisma as never);
  });

  it('scopes saveActivities upsert by clientId, source, and externalId', async () => {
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

  it('scopes exportPendingStrava lookup by clientId, source, and externalId', async () => {
    prisma.wearableConnection.findMany.mockResolvedValue([{ clientId: 'client-1' }]);
    prisma.sessionInstance.findMany.mockResolvedValue([
      {
        finishedAt: new Date('2026-12-01T11:00:00.000Z'),
        id: 'session-1',
        performedDurationSeconds: 2400,
        startedAt: new Date('2026-12-01T10:20:00.000Z'),
      },
    ]);

    const exported = await service.exportPendingStrava();

    expect(exported).toBe(1);
    expect(prisma.wearableActivity.findUnique).toHaveBeenCalledWith({
      where: {
        clientId_source_externalId: {
          clientId: 'client-1',
          externalId: 'session:session-1',
          source: 'STRAVA',
        },
      },
    });
    expect(prisma.wearableActivity.create).toHaveBeenCalledTimes(1);
  });
});
