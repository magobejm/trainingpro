import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../../../../common/prisma/prisma.service';
import { coachName } from '@trainerpro/shared';
import type { CoachAdminRepositoryPort, CoachAdminView, CreateCoachInput } from '../../domain/coach-admin.repository.port';

const COACH_USER_SELECT = { email: true, firstName: true, lastName: true } as const;

@Injectable()
export class CoachAdminRepositoryPrisma implements CoachAdminRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async activateCoach(adminSupabaseUid: string, coachMembershipId: string): Promise<CoachAdminView> {
    return this.updateCoachStatus(adminSupabaseUid, coachMembershipId, true);
  }

  async archiveCoach(adminSupabaseUid: string, coachMembershipId: string): Promise<CoachAdminView> {
    const organizationId = await this.resolveAdminOrganizationId(adminSupabaseUid);
    const membership = await this.findCoachMembership(organizationId, coachMembershipId);
    return this.withActiveClientCount(
      await this.prisma.organizationMember.update({
        where: { id: membership.id },
        data: { archivedAt: new Date(), isActive: false },
        include: { user: { select: COACH_USER_SELECT } },
      }),
    );
  }

  async createCoach(adminSupabaseUid: string, input: CreateCoachInput): Promise<CoachAdminView> {
    const organizationId = await this.resolveAdminOrganizationId(adminSupabaseUid);
    const userId = await this.resolveCoachUserId(input);
    const membership = await this.prisma.organizationMember.upsert({
      where: { organizationId_userId_role: { organizationId, role: Role.COACH, userId } },
      create: { organizationId, role: Role.COACH, userId },
      update: { archivedAt: null, isActive: true },
      include: { user: { select: COACH_USER_SELECT } },
    });
    return this.withActiveClientCount(membership);
  }

  async deactivateCoach(adminSupabaseUid: string, coachMembershipId: string): Promise<CoachAdminView> {
    return this.updateCoachStatus(adminSupabaseUid, coachMembershipId, false);
  }

  async listCoaches(adminSupabaseUid: string): Promise<CoachAdminView[]> {
    const organizationId = await this.resolveAdminOrganizationId(adminSupabaseUid);
    const memberships = await this.prisma.organizationMember.findMany({
      where: { archivedAt: null, organizationId, role: Role.COACH },
      include: { user: { select: COACH_USER_SELECT } },
      orderBy: { createdAt: 'desc' },
    });
    return this.toCoachViews(memberships);
  }

  async findCoachEmail(adminSupabaseUid: string, coachMembershipId: string): Promise<string> {
    const organizationId = await this.resolveAdminOrganizationId(adminSupabaseUid);
    const membership = await this.prisma.organizationMember.findFirst({
      where: { id: coachMembershipId, organizationId, role: Role.COACH },
      select: { user: { select: { email: true } } },
    });
    if (!membership) {
      throw new NotFoundException('Coach membership not found');
    }
    return membership.user.email;
  }

  async listClientEmails(adminSupabaseUid: string, coachMembershipId: string): Promise<string[]> {
    const organizationId = await this.resolveAdminOrganizationId(adminSupabaseUid);
    const membership = await this.prisma.organizationMember.findFirst({
      select: { id: true },
      where: { id: coachMembershipId, organizationId, role: Role.COACH },
    });
    if (!membership) {
      throw new NotFoundException('Coach membership not found');
    }
    const clients = await this.prisma.client.findMany({
      orderBy: { email: 'asc' },
      select: { email: true },
      where: { archivedAt: null, coachMembershipId: membership.id },
    });
    return clients.map((client) => client.email);
  }

  async listArchivedCoaches(adminSupabaseUid: string): Promise<CoachAdminView[]> {
    const organizationId = await this.resolveAdminOrganizationId(adminSupabaseUid);
    const memberships = await this.prisma.organizationMember.findMany({
      where: { archivedAt: { not: null }, organizationId, role: Role.COACH },
      include: { user: { select: COACH_USER_SELECT } },
      orderBy: { archivedAt: 'desc' },
    });
    return this.toCoachViews(memberships);
  }

  async restoreCoach(adminSupabaseUid: string, coachMembershipId: string): Promise<CoachAdminView> {
    const organizationId = await this.resolveAdminOrganizationId(adminSupabaseUid);
    const membership = await this.findArchivedCoachMembership(organizationId, coachMembershipId);
    return this.withActiveClientCount(
      await this.prisma.organizationMember.update({
        where: { id: membership.id },
        data: { archivedAt: null, isActive: true },
        include: { user: { select: COACH_USER_SELECT } },
      }),
    );
  }

  private async updateCoachStatus(
    adminSupabaseUid: string,
    coachMembershipId: string,
    isActive: boolean,
  ): Promise<CoachAdminView> {
    const organizationId = await this.resolveAdminOrganizationId(adminSupabaseUid);
    const membership = await this.findCoachMembership(organizationId, coachMembershipId);
    return this.withActiveClientCount(
      await this.prisma.organizationMember.update({
        where: { id: membership.id },
        data: { isActive },
        include: { user: { select: COACH_USER_SELECT } },
      }),
    );
  }

  private async resolveAdminOrganizationId(adminSupabaseUid: string): Promise<string> {
    const membership = await this.prisma.organizationMember.findFirst({
      where: {
        archivedAt: null,
        isActive: true,
        role: Role.ADMIN,
        user: { supabaseUid: adminSupabaseUid },
      },
      select: { organizationId: true },
    });
    if (!membership) {
      throw new ForbiddenException('Admin membership not found');
    }
    return membership.organizationId;
  }

  private async resolveCoachUserId(input: CreateCoachInput): Promise<string> {
    const existingUser = await this.prisma.user.findFirst({
      where: { OR: [{ email: input.email }, { supabaseUid: input.supabaseUid }] },
      select: { id: true },
    });
    const name = readProvidedName(input);
    if (existingUser) {
      if (Object.keys(name).length > 0) {
        await this.prisma.user.update({ where: { id: existingUser.id }, data: name });
      }
      return existingUser.id;
    }
    const createdUser = await this.prisma.user.create({
      data: { email: input.email, ...name, supabaseUid: input.supabaseUid },
      select: { id: true },
    });
    return createdUser.id;
  }

  private async findCoachMembership(organizationId: string, coachMembershipId: string) {
    const membership = await this.prisma.organizationMember.findFirst({
      where: { archivedAt: null, id: coachMembershipId, organizationId, role: Role.COACH },
      select: { id: true },
    });
    if (!membership) {
      throw new NotFoundException('Coach membership not found');
    }
    return membership;
  }

  private async findArchivedCoachMembership(organizationId: string, coachMembershipId: string) {
    const membership = await this.prisma.organizationMember.findFirst({
      where: { archivedAt: { not: null }, id: coachMembershipId, organizationId, role: Role.COACH },
      select: { id: true },
    });
    if (!membership) {
      throw new NotFoundException('Archived coach membership not found');
    }
    return membership;
  }

  private async withActiveClientCount(membership: CoachMembershipRow): Promise<CoachAdminView> {
    const activeClientCount = await this.prisma.client.count({
      where: { archivedAt: null, coachMembershipId: membership.id },
    });
    return this.toCoachView(membership, activeClientCount);
  }

  private async toCoachViews(memberships: CoachMembershipRow[]): Promise<CoachAdminView[]> {
    if (memberships.length === 0) {
      return [];
    }
    const grouped = await this.prisma.client.groupBy({
      _count: { _all: true },
      by: ['coachMembershipId'],
      where: { archivedAt: null, coachMembershipId: { in: memberships.map((membership) => membership.id) } },
    });
    const counts = new Map(grouped.map((row) => [row.coachMembershipId, row._count._all]));
    return memberships.map((membership) => this.toCoachView(membership, counts.get(membership.id) ?? 0));
  }

  private toCoachView(membership: CoachMembershipRow, activeClientCount: number): CoachAdminView {
    return {
      activeClientCount,
      archivedAt: membership.archivedAt?.toISOString() ?? null,
      coachMembershipId: membership.id,
      email: membership.user.email,
      firstName: membership.user.firstName,
      isActive: membership.isActive,
      lastName: membership.user.lastName,
      name: coachName(membership.user),
      userId: membership.userId,
    };
  }
}

type CoachMembershipRow = {
  archivedAt?: Date | null;
  id: string;
  isActive: boolean;
  user: { email: string; firstName: null | string; lastName: null | string };
  userId: string;
};

function readProvidedName(input: CreateCoachInput): { firstName?: string; lastName?: string } {
  const firstName = input.firstName?.trim();
  const lastName = input.lastName?.trim();
  return { ...(firstName ? { firstName } : {}), ...(lastName ? { lastName } : {}) };
}
