import { OrgMetricsService } from '../../src/modules/org/application/org-metrics.service';

const names = { resolve: jest.fn().mockResolvedValue(null) } as never;

describe('OrgMetricsService.coachMetrics batched queries', () => {
  it('computes multi-coach metrics in batched queries without N+1 loops', async () => {
    const prisma = {
      $queryRaw: jest
        .fn()
        .mockResolvedValueOnce([
          { active: 4, archived: 1, coachMembershipId: 'coach-1' },
          { active: 1, archived: 0, coachMembershipId: 'coach-2' },
        ])
        .mockResolvedValueOnce([
          { avgHours: 2.34, coachMembershipId: 'coach-1' },
          { avgHours: 1.5, coachMembershipId: 'coach-2' },
        ]),
      client: { count: jest.fn() },
      incident: { findMany: jest.fn() },
      organizationMember: {
        findFirst: jest.fn().mockResolvedValue({ organizationId: 'org-1' }),
        findMany: jest.fn().mockResolvedValue([
          { id: 'coach-1', user: { email: 'c1@trainerpro.local' } },
          { id: 'coach-2', user: { email: 'c2@trainerpro.local' } },
        ]),
      },
      weeklyReport: {
        aggregate: jest.fn(),
        groupBy: jest.fn().mockResolvedValue([
          { _avg: { adherencePercent: 86 }, coachMembershipId: 'coach-1' },
          { _avg: { adherencePercent: 95 }, coachMembershipId: 'coach-2' },
        ]),
      },
    };
    const service = new OrgMetricsService(prisma as never, names);

    const res = await service.coachMetrics('admin-1');

    expect(res).toEqual({
      coaches: [
        {
          activeClients: 4,
          adherencePercent: 86,
          archivedClients: 1,
          coachEmail: 'c1@trainerpro.local',
          coachName: 'C1',
          incidentResponseHours: 2.3,
        },
        {
          activeClients: 1,
          adherencePercent: 95,
          archivedClients: 0,
          coachEmail: 'c2@trainerpro.local',
          coachName: 'C2',
          incidentResponseHours: 1.5,
        },
      ],
    });
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(2);
    expect(prisma.weeklyReport.groupBy).toHaveBeenCalledTimes(1);
    expect(prisma.client.count).not.toHaveBeenCalled();
    expect(prisma.incident.findMany).not.toHaveBeenCalled();
    expect(prisma.weeklyReport.aggregate).not.toHaveBeenCalled();
  });
});

describe('OrgMetricsService.coachMetrics zero active clients', () => {
  it('shows zeros without clients and the real count below three clients', async () => {
    const prisma = {
      $queryRaw: jest
        .fn()
        .mockResolvedValueOnce([
          { active: 0, archived: 2, coachMembershipId: 'coach-empty' },
          { active: 1, archived: 0, coachMembershipId: 'coach-small' },
        ])
        .mockResolvedValueOnce([]),
      organizationMember: {
        findFirst: jest.fn().mockResolvedValue({ organizationId: 'org-1' }),
        findMany: jest.fn().mockResolvedValue([
          { id: 'coach-empty', user: { email: 'empty@trainerpro.local' } },
          { id: 'coach-none', user: { email: 'none@trainerpro.local' } },
          { id: 'coach-small', user: { email: 'small@trainerpro.local' } },
        ]),
      },
      weeklyReport: {
        groupBy: jest.fn().mockResolvedValue([{ _avg: { adherencePercent: 40 }, coachMembershipId: 'coach-empty' }]),
      },
    };
    const service = new OrgMetricsService(prisma as never, names);

    const res = await service.coachMetrics('admin-1');

    expect(res.coaches).toEqual([
      {
        activeClients: 0,
        adherencePercent: 0,
        archivedClients: 2,
        coachEmail: 'empty@trainerpro.local',
        coachName: 'Empty',
        incidentResponseHours: null,
      },
      {
        activeClients: 0,
        adherencePercent: 0,
        archivedClients: 0,
        coachEmail: 'none@trainerpro.local',
        coachName: 'None',
        incidentResponseHours: null,
      },
      {
        activeClients: 1,
        adherencePercent: 0,
        archivedClients: 0,
        coachEmail: 'small@trainerpro.local',
        coachName: 'Small',
        incidentResponseHours: null,
      },
    ]);
  });
});

describe('OrgMetricsService.coachMetrics empty organization', () => {
  it('returns empty coaches list without running metric queries when org has no coaches', async () => {
    const prisma = {
      $queryRaw: jest.fn(),
      organizationMember: {
        findFirst: jest.fn().mockResolvedValue({ organizationId: 'org-1' }),
        findMany: jest.fn().mockResolvedValue([]),
      },
      weeklyReport: { groupBy: jest.fn() },
    };
    const service = new OrgMetricsService(prisma as never, names);

    await expect(service.coachMetrics('admin-1')).resolves.toEqual({ coaches: [] });
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
    expect(prisma.weeklyReport.groupBy).not.toHaveBeenCalled();
  });
});
