import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { NotificationTopic as PrismaNotificationTopic, Role } from '@prisma/client';
import type { AuthContext } from '../../../../common/auth-context/auth-context';
import { completeQueryPage, queryPageWindow } from '../../../../common/pagination/page-query';
import { PrismaService } from '../../../../common/prisma/prisma.service';
import { deviceTokenIsActive } from '../../domain/device-token-active';
import { DEFAULT_PREFERENCE_TOPICS } from '../../domain/notifications.constants';
import type {
  ListNotificationEventsQuery,
  NotificationEventView,
  NotificationTopic,
  NotificationsRepositoryPort,
  NotificationPreferenceView,
  RegisterDeviceTokenInput,
} from '../../domain/notifications.repository.port';
import {
  isUniqueError,
  mapNotificationEvent,
  mapPreferenceRow,
  toDateKey,
  toDateOnly,
  toJsonValue,
  toPrismaTopic,
} from './notifications.repository.helpers';

@Injectable()
export class NotificationsRepositoryPrisma implements NotificationsRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async registerDeviceToken(context: AuthContext, input: RegisterDeviceTokenInput) {
    const owner = await this.resolveDeviceTokenOwner(context);
    await this.prisma.notificationDeviceToken.upsert({
      where: { token: input.token },
      create: {
        clientId: owner.clientId,
        isActive: deviceTokenIsActive(input.enabled),
        lastSeenAt: new Date(),
        membershipId: owner.membershipId,
        organizationId: owner.organizationId,
        platform: input.platform,
        role: owner.role,
        token: input.token,
      },
      update: {
        clientId: owner.clientId,
        isActive: deviceTokenIsActive(input.enabled),
        lastSeenAt: new Date(),
        membershipId: owner.membershipId,
        organizationId: owner.organizationId,
        platform: input.platform,
        role: owner.role,
      },
    });
  }

  async listEventsForCoach(
    context: AuthContext,
    query: ListNotificationEventsQuery,
  ): Promise<{ items: NotificationEventView[]; nextCursor?: string | null }> {
    const coachMembershipId = await this.readCoachMembershipId(context);
    const limit = query.limit ?? 20;
    const pageQuery = { cursor: query.cursor, limit };
    const { after, take } = queryPageWindow(pageQuery);
    if (after && !Number.isFinite(Date.parse(after.sort))) {
      throw new BadRequestException('cursor: invalid');
    }
    const rows = await this.prisma.notificationEventLog.findMany({
      include: { client: { select: { firstName: true, lastName: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take,
      where: {
        coachMembershipId,
        ...(after
          ? {
              OR: [{ createdAt: { lt: new Date(after.sort) } }, { createdAt: new Date(after.sort), id: { lt: after.id } }],
            }
          : {}),
      },
    });
    const page = completeQueryPage(rows, pageQuery, {
      direction: 'desc',
      id: (row) => row.id,
      sort: (row) => row.createdAt.toISOString(),
    });
    return { items: page.items.map(mapNotificationEvent), nextCursor: page.nextCursor };
  }

  async listPreferencesForCoach(context: AuthContext): Promise<NotificationPreferenceView[]> {
    const coachMembershipId = await this.readCoachMembershipId(context);
    await this.ensureDefaultPreferences(coachMembershipId);
    const rows = await this.prisma.notificationPreference.findMany({
      where: { coachMembershipId },
      orderBy: { topic: 'asc' },
    });
    return rows.map(mapPreferenceRow);
  }

  async setPreferenceForCoach(
    context: AuthContext,
    topic: NotificationTopic,
    enabled: boolean,
  ): Promise<NotificationPreferenceView> {
    const coachMembershipId = await this.readCoachMembershipId(context);
    const row = await this.prisma.notificationPreference.upsert({
      where: { coachMembershipId_topic: { coachMembershipId, topic: toPrismaTopic(topic) } },
      create: { coachMembershipId, enabled, topic: toPrismaTopic(topic) },
      update: { enabled },
    });
    return mapPreferenceRow(row);
  }

  async deactivateDeviceToken(context: AuthContext, token: string): Promise<void> {
    const owner = await this.resolveDeviceTokenOwner(context);
    const row = await this.prisma.notificationDeviceToken.findUnique({ where: { token } });
    if (!row || !ownsToken(owner, row)) {
      return;
    }
    await this.prisma.notificationDeviceToken.update({
      data: { isActive: false },
      where: { id: row.id },
    });
  }

  async emitSessionCompletedEvent(sessionId: string): Promise<void> {
    const row = await this.prisma.sessionInstance.findFirst({
      where: { archivedAt: null, id: sessionId, isCompleted: true },
      select: { clientId: true, coachMembershipId: true, organizationId: true },
    });
    if (!row) {
      return;
    }
    await this.createEventIfMissing({
      clientId: row.clientId,
      coachMembershipId: row.coachMembershipId,
      dedupeKey: `session-completed:${sessionId}`,
      organizationId: row.organizationId,
      payloadJson: { sessionId },
      topic: PrismaNotificationTopic.SESSION_COMPLETED,
    });
  }

  async emitIncidentCriticalEvent(incidentId: string): Promise<void> {
    const row = await this.prisma.incident.findFirst({
      where: { archivedAt: null, id: incidentId, severity: 'CRITICAL' },
      select: { clientId: true, coachMembershipId: true, organizationId: true },
    });
    if (!row) {
      return;
    }
    await this.createEventIfMissing({
      clientId: row.clientId,
      coachMembershipId: row.coachMembershipId,
      dedupeKey: `incident-critical:${incidentId}`,
      organizationId: row.organizationId,
      payloadJson: { incidentId },
      topic: PrismaNotificationTopic.INCIDENT_CRITICAL,
    });
  }

  async runBatchJobs(now: Date): Promise<{ createdEvents: number }> {
    const inactive = await this.createInactiveClientEvents(now);
    const adherence = await this.createLowAdherenceEvents(now);
    const reminders = await this.createReminderEvents(now);
    return { createdEvents: inactive + adherence + reminders };
  }

  private async createInactiveClientEvents(now: Date): Promise<number> {
    const threshold = new Date(now);
    threshold.setDate(threshold.getDate() - 3);
    const rows = await this.prisma.$queryRaw<
      Array<{ clientId: string; coachMembershipId: string; lastCompletedAt: Date | null; organizationId: string }>
    >`
      SELECT
        c.id AS "clientId",
        c.coach_membership_id AS "coachMembershipId",
        c.organization_id AS "organizationId",
        MAX(s.session_date) AS "lastCompletedAt"
      FROM client c
      LEFT JOIN session_instance s
        ON s.client_id = c.id
       AND s.archived_at IS NULL
       AND s.is_completed = true
      WHERE c.archived_at IS NULL
      GROUP BY c.id, c.coach_membership_id, c.organization_id
      HAVING MAX(s.session_date) IS NULL
          OR (MAX(s.session_date)::timestamp AT TIME ZONE 'UTC') < ${threshold}
    `;
    const dateKey = toDateKey(now);
    return this.createEventsSkipDuplicates(
      rows.map((row) => ({
        clientId: row.clientId,
        coachMembershipId: row.coachMembershipId,
        dedupeKey: `inactive-3d:${row.clientId}:${dateKey}`,
        organizationId: row.organizationId,
        payloadJson: { lastCompletedAt: row.lastCompletedAt?.toISOString() ?? null },
        topic: PrismaNotificationTopic.CLIENT_INACTIVE_3D,
      })),
    );
  }

  private async createLowAdherenceEvents(now: Date): Promise<number> {
    const from = new Date(now);
    from.setDate(from.getDate() - 7);
    const fromKey = toDateKey(from);
    const rows = await this.prisma.$queryRaw<
      Array<{ clientId: string; coachMembershipId: string; completed: number; organizationId: string; total: number }>
    >`
      SELECT
        client_id AS "clientId",
        coach_membership_id AS "coachMembershipId",
        organization_id AS "organizationId",
        (COUNT(*) FILTER (WHERE is_completed = true))::int AS "completed",
        COUNT(*)::int AS "total"
      FROM session_instance
      WHERE archived_at IS NULL
        AND session_date >= ${fromKey}::date
        AND status IN ('COMPLETED', 'PENDING')
      GROUP BY client_id, coach_membership_id, organization_id
      HAVING COUNT(*) >= 2
         AND (COUNT(*) FILTER (WHERE is_completed = true))::float / COUNT(*)::float < 0.5
    `;
    const dateKey = toDateKey(now);
    return this.createEventsSkipDuplicates(
      rows.map((item) => ({
        clientId: item.clientId,
        coachMembershipId: item.coachMembershipId,
        dedupeKey: `adherence-low:${item.clientId}:${dateKey}`,
        organizationId: item.organizationId,
        payloadJson: { completed: item.completed, total: item.total },
        topic: PrismaNotificationTopic.ADHERENCE_LOW_WEEKLY,
      })),
    );
  }

  private async createReminderEvents(now: Date): Promise<number> {
    const today = toDateOnly(now);
    const rows = await this.prisma.sessionInstance.findMany({
      where: { archivedAt: null, sessionDate: today, status: 'PENDING' },
      select: { clientId: true, coachMembershipId: true, id: true, organizationId: true },
    });
    const dateKey = toDateKey(now);
    return this.createEventsSkipDuplicates(
      rows.map((row) => ({
        clientId: row.clientId,
        coachMembershipId: row.coachMembershipId,
        dedupeKey: `client-reminder:${row.id}:${dateKey}`,
        organizationId: row.organizationId,
        payloadJson: { sessionId: row.id },
        topic: PrismaNotificationTopic.CLIENT_REMINDER,
      })),
    );
  }

  private async createEventsSkipDuplicates(
    inputs: Array<{
      clientId?: string;
      coachMembershipId?: string;
      dedupeKey: string;
      organizationId: string;
      payloadJson?: Record<string, unknown>;
      topic: PrismaNotificationTopic;
    }>,
  ): Promise<number> {
    if (inputs.length === 0) {
      return 0;
    }
    const result = await this.prisma.notificationEventLog.createMany({
      data: inputs.map((input) => ({
        clientId: input.clientId ?? null,
        coachMembershipId: input.coachMembershipId ?? null,
        dedupeKey: input.dedupeKey,
        organizationId: input.organizationId,
        payloadJson: toJsonValue(input.payloadJson),
        topic: input.topic,
      })),
      skipDuplicates: true,
    });
    return result.count;
  }

  private async createEventIfMissing(input: {
    clientId?: string;
    coachMembershipId?: string;
    dedupeKey: string;
    organizationId: string;
    payloadJson?: Record<string, unknown>;
    topic: PrismaNotificationTopic;
  }): Promise<number> {
    try {
      await this.prisma.notificationEventLog.create({
        data: {
          clientId: input.clientId ?? null,
          coachMembershipId: input.coachMembershipId ?? null,
          dedupeKey: input.dedupeKey,
          organizationId: input.organizationId,
          payloadJson: toJsonValue(input.payloadJson),
          topic: input.topic,
        },
      });
      return 1;
    } catch (error) {
      if (isUniqueError(error)) {
        return 0;
      }
      throw error;
    }
  }

  private async ensureDefaultPreferences(coachMembershipId: string): Promise<void> {
    await this.prisma.notificationPreference.createMany({
      data: DEFAULT_PREFERENCE_TOPICS.map((topic) => ({ coachMembershipId, enabled: true, topic })),
      skipDuplicates: true,
    });
  }

  private async readCoachMembershipId(context: AuthContext): Promise<string> {
    if (context.activeRole !== 'coach') {
      throw new ForbiddenException('Only coach can manage notification preferences');
    }
    const membership = await this.prisma.organizationMember.findFirst({
      where: {
        archivedAt: null,
        isActive: true,
        role: Role.COACH,
        user: { supabaseUid: context.subject },
      },
      select: { id: true },
    });
    if (!membership) {
      throw new NotFoundException('Coach membership not found');
    }
    return membership.id;
  }

  private async resolveDeviceTokenOwner(context: AuthContext): Promise<{
    clientId: string | null;
    membershipId: string | null;
    organizationId: string;
    role: Role;
  }> {
    if (context.activeRole === 'coach') {
      return this.readCoachOwner(context.subject);
    }
    if (context.activeRole === 'client') {
      return this.readClientOwner(context.email);
    }
    throw new ForbiddenException('Only coach/client can register device token');
  }

  private async readCoachOwner(subject: string) {
    const membership = await this.prisma.organizationMember.findFirst({
      where: {
        archivedAt: null,
        isActive: true,
        role: Role.COACH,
        user: { supabaseUid: subject },
      },
      select: { id: true, organizationId: true },
    });
    if (!membership) {
      throw new NotFoundException('Coach membership not found');
    }
    return {
      clientId: null,
      membershipId: membership.id,
      organizationId: membership.organizationId,
      role: Role.COACH,
    };
  }

  private async readClientOwner(email: string | undefined) {
    const client = await this.prisma.client.findFirst({
      where: { archivedAt: null, email: email ?? '' },
      select: { id: true, organizationId: true },
    });
    if (!client) {
      throw new NotFoundException('Client profile not found');
    }
    return {
      clientId: client.id,
      membershipId: null,
      organizationId: client.organizationId,
      role: Role.CLIENT,
    };
  }
}

function ownsToken(
  owner: { clientId: string | null; membershipId: string | null; role: Role },
  row: { clientId: string | null; membershipId: string | null },
): boolean {
  if (owner.role === Role.COACH) {
    return row.membershipId === owner.membershipId;
  }
  return owner.clientId !== null && row.clientId === owner.clientId;
}
