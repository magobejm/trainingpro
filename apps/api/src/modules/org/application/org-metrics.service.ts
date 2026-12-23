import { ForbiddenException, Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import { coachDisplayName, coachName, estimateBilling } from '@trainerpro/shared';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CoachDisplayNameResolver } from '../../chat/infra/supabase/coach-display-name.resolver';

@Injectable()
export class OrgMetricsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly names: CoachDisplayNameResolver,
  ) {}

  async coachMetrics(adminUid: string) {
    const organizationId = await this.organizationId(adminUid);
    const coaches = await this.prisma.organizationMember.findMany({
      select: { id: true, user: { select: { email: true, firstName: true, lastName: true, supabaseUid: true } } },
      where: { archivedAt: null, isActive: true, organizationId, role: Role.COACH },
    });
    if (coaches.length === 0) {
      return { coaches: [] };
    }
    const coachIds = coaches.map((coach) => coach.id);
    const [clientCounts, adherenceRows, incidentRows] = await Promise.all([
      this.prisma.$queryRaw<Array<{ active: number; archived: number; coachMembershipId: string }>>`
        SELECT
          coach_membership_id AS "coachMembershipId",
          (COUNT(*) FILTER (WHERE archived_at IS NULL))::int AS "active",
          (COUNT(*) FILTER (WHERE archived_at IS NOT NULL))::int AS "archived"
        FROM client
        WHERE coach_membership_id = ANY(${coachIds}::uuid[])
        GROUP BY coach_membership_id
      `,
      this.prisma.weeklyReport.groupBy({
        _avg: { adherencePercent: true },
        by: ['coachMembershipId'],
        where: { coachMembershipId: { in: coachIds } },
      }),
      this.prisma.$queryRaw<Array<{ avgHours: number | null; coachMembershipId: string }>>`
        SELECT
          coach_membership_id AS "coachMembershipId",
          AVG(EXTRACT(EPOCH FROM (reviewed_at - created_at)) / 3600.0)::float AS "avgHours"
        FROM incident
        WHERE coach_membership_id = ANY(${coachIds}::uuid[])
          AND reviewed_at IS NOT NULL
        GROUP BY coach_membership_id
      `,
    ]);
    const countsByCoach = new Map(clientCounts.map((row) => [row.coachMembershipId, row]));
    const adherenceByCoach = new Map(adherenceRows.map((row) => [row.coachMembershipId, row._avg.adherencePercent ?? null]));
    const responseByCoach = new Map(incidentRows.map((row) => [row.coachMembershipId, row.avgHours]));
    const coachesWithNames = await Promise.all(
      coaches.map(async (coach) => {
        const counts = countsByCoach.get(coach.id);
        const active = counts?.active ?? 0;
        const archived = counts?.archived ?? 0;
        const avgHours = responseByCoach.get(coach.id);
        const responseHours = avgHours == null ? null : Math.round(avgHours * 10) / 10;
        return {
          activeClients: active,
          adherencePercent: active === 0 ? 0 : (adherenceByCoach.get(coach.id) ?? 0),
          archivedClients: archived,
          coachEmail: coach.user.email,
          coachName: await this.metricName(coach.user),
          incidentResponseHours: responseHours,
        };
      }),
    );
    return { coaches: coachesWithNames };
  }

  private async metricName(user: {
    email: string;
    firstName: null | string;
    lastName: null | string;
    supabaseUid: string;
  }): Promise<string> {
    const stored = coachName(user);
    if (stored !== coachDisplayName(user.email)) return stored;
    const fromAuth = await this.names.resolve({ email: user.email, supabaseUid: user.supabaseUid });
    if (fromAuth && fromAuth !== user.email) return fromAuth;
    return stored;
  }

  async billingEstimate(adminUid: string) {
    const organizationId = await this.organizationId(adminUid);
    const day = utcDay(new Date());
    const [active, subscription] = await Promise.all([
      this.recordOrganization(organizationId, day),
      this.prisma.organizationSubscription.findUnique({ where: { organizationId } }),
    ]);
    const peak = await this.monthPeak(organizationId, day);
    const clientLimit = subscription?.clientLimit ?? 0;
    return {
      activeClients: active,
      billableMonthly: estimateBilling(peak).monthly,
      clientLimit,
      estimatedMonthly: estimateBilling(clientLimit).monthly,
      peakActiveClients: peak,
    };
  }

  async recordDailySnapshots(now = new Date()): Promise<{ recorded: number }> {
    const day = utcDay(now);
    const organizations = await this.prisma.organization.findMany({ select: { id: true } });
    for (const organization of organizations) {
      await this.writeSnapshot(organization.id, day, await this.reconcileSeatCounter(organization.id));
    }
    return { recorded: organizations.length };
  }

  /**
   * Stores the real number of non-archived clients as the seat counter.
   * The subscription row is locked before counting, so a concurrent claim or
   * release waits and then applies on top of the reconciled value.
   */
  async reconcileSeatCounter(organizationId: string): Promise<number> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT id FROM organization_subscription WHERE organization_id = ${organizationId}::uuid FOR UPDATE
      `;
      const active = await tx.client.count({ where: { archivedAt: null, organizationId } });
      await tx.organizationSubscription.updateMany({ where: { organizationId }, data: { activeClientCount: active } });
      return active;
    });
  }

  private async recordOrganization(organizationId: string, day: Date): Promise<number> {
    const active = await this.prisma.client.count({ where: { archivedAt: null, organizationId } });
    await this.writeSnapshot(organizationId, day, active);
    return active;
  }

  private async writeSnapshot(organizationId: string, day: Date, active: number): Promise<void> {
    await this.prisma.$executeRaw`
      INSERT INTO billing_snapshot (id, organization_id, day, active_client_count)
      VALUES (gen_random_uuid(), ${organizationId}::uuid, ${day}::date, ${active})
      ON CONFLICT (organization_id, day) DO UPDATE
      SET active_client_count = GREATEST(billing_snapshot.active_client_count, EXCLUDED.active_client_count)
    `;
  }

  private async monthPeak(organizationId: string, day: Date): Promise<number> {
    const month = utcMonthRange(day);
    const peak = await this.prisma.billingSnapshot.aggregate({
      _max: { activeClientCount: true },
      where: { day: { gte: month.start, lt: month.end }, organizationId },
    });
    return peak._max.activeClientCount ?? 0;
  }

  private async organizationId(adminUid: string) {
    const membership = await this.prisma.organizationMember.findFirst({
      where: { archivedAt: null, isActive: true, role: Role.ADMIN, user: { supabaseUid: adminUid } },
    });
    if (!membership) throw new ForbiddenException('Admin membership not found');
    return membership.organizationId;
  }
}

function utcDay(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function utcMonthRange(day: Date): { end: Date; start: Date } {
  return {
    end: new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 1)),
    start: new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1)),
  };
}
