import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import type { AuthContext } from '../../../../common/auth-context/auth-context';
import type { PrismaService } from '../../../../common/prisma/prisma.service';
import type { ClientDataPayload } from './client.repository.prisma.mappers';

export type CoachMembership = {
  id: string;
  organizationId: string;
};

type PrismaClientWithObjective = Prisma.ClientGetPayload<{
  include: {
    objectiveRef: true;
    trainingPlan: { select: { id: true; name: true } };
  };
}>;

export async function claimClientSeat(tx: Prisma.TransactionClient, organizationId: string): Promise<void> {
  const subscription = await tx.organizationSubscription.findUnique({
    where: { organizationId },
    select: { id: true },
  });
  if (!subscription) {
    throw new ConflictException('Organization subscription not configured');
  }
  const claimed = await tx.$executeRaw`
    WITH claimed AS (
      UPDATE organization_subscription
      SET active_client_count = active_client_count + 1,
          updated_at = NOW()
      WHERE organization_id = ${organizationId}::uuid
        AND active_client_count < client_limit
      RETURNING organization_id, active_client_count
    )
    INSERT INTO billing_snapshot (id, organization_id, day, active_client_count)
    SELECT gen_random_uuid(), organization_id, (clock_timestamp() AT TIME ZONE 'UTC')::date, active_client_count
    FROM claimed
    ON CONFLICT (organization_id, day) DO UPDATE
    SET active_client_count = GREATEST(billing_snapshot.active_client_count, EXCLUDED.active_client_count)
  `;
  if (claimed === 0) {
    throw new ConflictException('Client limit reached for organization');
  }
}

export async function releaseClientSeat(tx: Prisma.TransactionClient, organizationId: string): Promise<void> {
  await tx.$executeRaw`
    WITH previous AS (
      SELECT organization_id, active_client_count
      FROM organization_subscription
      WHERE organization_id = ${organizationId}::uuid
      FOR UPDATE
    ), released AS (
      UPDATE organization_subscription AS subscription
      SET active_client_count = GREATEST(previous.active_client_count - 1, 0),
          updated_at = NOW()
      FROM previous
      WHERE subscription.organization_id = previous.organization_id
      RETURNING previous.organization_id, previous.active_client_count
    )
    INSERT INTO billing_snapshot (id, organization_id, day, active_client_count)
    SELECT gen_random_uuid(), organization_id, (clock_timestamp() AT TIME ZONE 'UTC')::date, active_client_count
    FROM released
    ON CONFLICT (organization_id, day) DO UPDATE
    SET active_client_count = GREATEST(billing_snapshot.active_client_count, EXCLUDED.active_client_count)
  `;
}

export async function archiveClientAndReleaseSeat(
  tx: Prisma.TransactionClient,
  clientId: string,
  organizationId: string,
  data: Prisma.ClientUpdateManyMutationInput,
): Promise<void> {
  const archived = await tx.client.updateMany({
    where: { archivedAt: null, id: clientId },
    data,
  });
  if (archived.count === 0) return;
  await releaseClientSeat(tx, organizationId);
}

export async function restoreArchivedClient(
  tx: Prisma.TransactionClient,
  clientId: string,
  coachMembershipId: string,
  organizationId: string,
  updatedBy: string,
  email: string,
): Promise<void> {
  const restored = await tx.client.updateMany({
    where: { archivedAt: { not: null }, coachMembershipId, id: clientId, organizationId },
    data: { archivedAt: null, archivedBy: null, updatedBy },
  });
  if (restored.count === 0) throw new NotFoundException('Archived client not found');

  await claimClientSeat(tx, organizationId);
  await tx.user.updateMany({ where: { email }, data: { isActive: true } });
  await tx.organizationMember.updateMany({
    where: { organizationId, role: Role.CLIENT, user: { email } },
    data: { archivedAt: null, isActive: true },
  });
}

export async function claimTrainingPlanAssignment(
  tx: Prisma.TransactionClient,
  clientId: string,
  trainingPlanId: null | string,
): Promise<void> {
  const current = await tx.client.findFirst({
    where: { id: clientId },
    select: { trainingPlanId: true },
  });
  const claimed = await tx.client.updateMany({
    where: { id: clientId, trainingPlanId: current?.trainingPlanId ?? null },
    data: { trainingPlanId },
  });
  if (claimed.count === 0) {
    throw new ConflictException('Training plan assignment changed');
  }
}

export async function ensureClientMembership(
  tx: Prisma.TransactionClient,
  organizationId: string,
  input: { clientSupabaseUid?: string; email: string },
): Promise<void> {
  if (!input.clientSupabaseUid) {
    return;
  }
  const user = await resolveClientUser(tx, input.clientSupabaseUid, input.email);
  await upsertClientMembership(tx, organizationId, user.id);
}

export async function tryRestoreArchivedClient(
  tx: Prisma.TransactionClient,
  organizationId: string,
  clientData: ClientDataPayload,
  updatedBy: string,
): Promise<null | PrismaClientWithObjective> {
  const archived = await findArchivedClientByEmail(tx, organizationId, clientData.email);
  if (!archived) {
    return null;
  }
  return restoreClient(tx, archived.id, clientData, updatedBy);
}

function findArchivedClientByEmail(tx: Prisma.TransactionClient, organizationId: string, email: string) {
  return tx.client.findFirst({
    where: { archivedAt: { not: null }, email, organizationId },
    orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
    select: { id: true },
  });
}

function restoreClient(tx: Prisma.TransactionClient, id: string, data: ClientDataPayload, updatedBy: string) {
  const { objectiveId, trainingPlanId, ...rest } = data;
  return tx.client.update({
    where: { id },
    data: {
      ...rest,
      archivedAt: null,
      archivedBy: null,
      objectiveId,
      trainingPlanId: trainingPlanId ?? null,
      updatedBy,
    },
    include: {
      objectiveRef: true,
      trainingPlan: { select: { id: true, name: true } },
    },
  }) as unknown as Promise<PrismaClientWithObjective>;
}

export async function ensureUniqueClientEmail(
  tx: Prisma.TransactionClient,
  organizationId: string,
  email: string,
): Promise<void> {
  const existing = await tx.client.findFirst({
    where: { archivedAt: null, email, organizationId },
    select: { id: true },
  });
  if (existing) {
    throw new ConflictException('Client email already exists');
  }
}

export async function ensureEmailNotUsedByPrivilegedMembership(
  tx: Prisma.TransactionClient,
  organizationId: string,
  email: string,
): Promise<void> {
  const existing = await tx.organizationMember.findFirst({
    where: {
      archivedAt: null,
      isActive: true,
      organizationId,
      role: { in: [Role.ADMIN, Role.COACH] },
      user: { email },
    },
    select: { id: true },
  });
  if (existing) {
    throw new ConflictException('Email already belongs to an admin or coach');
  }
}

export async function readActiveClient(
  tx: Prisma.TransactionClient,
  membership: CoachMembership,
  clientId: string,
): Promise<{ id: string }> {
  const client = await tx.client.findFirst({
    where: {
      archivedAt: null,
      coachMembershipId: membership.id,
      id: clientId,
    },
    select: { id: true },
  });
  if (!client) {
    throw new NotFoundException('Client not found');
  }
  return client;
}

export async function resolveCoachMembership(
  context: AuthContext,
  tx: Prisma.TransactionClient | PrismaService,
): Promise<CoachMembership> {
  const membership = await tx.organizationMember.findFirst({
    where: {
      archivedAt: null,
      isActive: true,
      role: Role.COACH,
      user: { supabaseUid: context.subject },
    },
    select: { id: true, organizationId: true },
  });
  if (!membership) {
    throw new ForbiddenException('Coach membership not found');
  }
  return membership;
}

async function resolveClientUser(tx: Prisma.TransactionClient, supabaseUid: string, email: string): Promise<{ id: string }> {
  const bySubject = await readUserBySubject(tx, supabaseUid);
  const byEmail = await readUserByEmail(tx, email);
  if (bySubject && byEmail && bySubject.id !== byEmail.id) {
    return reconcileConflictingUsers(tx, byEmail.id, supabaseUid);
  }
  if (bySubject) {
    return updateSubjectUser(tx, bySubject.id, email);
  }
  if (byEmail) {
    return updateEmailUser(tx, byEmail.id, supabaseUid);
  }
  return createClientUser(tx, email, supabaseUid);
}

async function upsertClientMembership(tx: Prisma.TransactionClient, organizationId: string, userId: string): Promise<void> {
  await tx.organizationMember.upsert({
    where: {
      organizationId_userId_role: {
        organizationId,
        role: Role.CLIENT,
        userId,
      },
    },
    create: { organizationId, role: Role.CLIENT, userId },
    update: { archivedAt: null, isActive: true },
  });
}

function readUserBySubject(tx: Prisma.TransactionClient, supabaseUid: string) {
  return tx.user.findUnique({
    where: { supabaseUid },
    select: { id: true },
  });
}

function readUserByEmail(tx: Prisma.TransactionClient, email: string) {
  return tx.user.findUnique({
    where: { email },
    select: { id: true },
  });
}

function reconcileConflictingUsers(
  tx: Prisma.TransactionClient,
  userId: string,
  supabaseUid: string,
): Promise<{ id: string }> {
  return tx.user.update({
    where: { id: userId },
    data: { isActive: true, supabaseUid },
    select: { id: true },
  });
}

function updateSubjectUser(tx: Prisma.TransactionClient, userId: string, email: string): Promise<{ id: string }> {
  return tx.user.update({
    where: { id: userId },
    data: { email, isActive: true },
    select: { id: true },
  });
}

function updateEmailUser(tx: Prisma.TransactionClient, userId: string, supabaseUid: string): Promise<{ id: string }> {
  return tx.user.update({
    where: { id: userId },
    data: { isActive: true, supabaseUid },
    select: { id: true },
  });
}

function createClientUser(tx: Prisma.TransactionClient, email: string, supabaseUid: string): Promise<{ id: string }> {
  return tx.user.create({
    data: { email, supabaseUid },
    select: { id: true },
  });
}
