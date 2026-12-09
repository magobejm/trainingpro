import { OrgMetricsService } from '../../src/modules/org/application/org-metrics.service';

describe('OrgMetricsService.coachMetrics batched queries', () => {
  it('computes multi-coach metrics in batched queries without N+1 loops and enforces privacy threshold', async () => {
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
    const service = new OrgMetricsService(prisma as never);

    const res = await service.coachMetrics('admin-1');

    expect(res).toEqual({
      coaches: [
        {
          activeClients: 4,
          adherencePercent: 86,
          archivedClients: 1,
          coachEmail: 'c1@trainerpro.local',
          incidentResponseHours: 2.3,
        },
        {
          activeClients: null,
          adherencePercent: null,
          archivedClients: null,
          coachEmail: 'c2@trainerpro.local',
          incidentResponseHours: null,
        },
      ],
    });
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(2);
    expect(prisma.weeklyReport.groupBy).toHaveBeenCalledTimes(1);
    expect(prisma.client.count).not.toHaveBeenCalled();
    expect(prisma.incident.findMany).not.toHaveBeenCalled();
    expect(prisma.weeklyReport.aggregate).not.toHaveBeenCalled();
  });

  it('returns empty coaches list without running metric queries when org has no coaches', async () => {
    const prisma = {
      $queryRaw: jest.fn(),
      organizationMember: {
        findFirst: jest.fn().mockResolvedValue({ organizationId: 'org-1' }),
        findMany: jest.fn().mockResolvedValue([]),
      },
      weeklyReport: { groupBy: jest.fn() },
    };
    const service = new OrgMetricsService(prisma as never);

    await expect(service.coachMetrics('admin-1')).resolves.toEqual({ coaches: [] });
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
    expect(prisma.weeklyReport.groupBy).not.toHaveBeenCalled();
  });
});
