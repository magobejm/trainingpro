import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { ClientFollowup, CreateClientFollowup } from '@trainerpro/shared';
import type { AuthContext } from '../../../common/auth-context/auth-context';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { readActiveClient, resolveCoachMembership } from '../../clients/infra/prisma/client.repository.prisma.ops';

@Injectable()
export class ClientFollowupsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(context: AuthContext, clientId: string): Promise<ClientFollowup[]> {
    const owner = await this.owner(context, clientId);
    const rows = await this.prisma.clientFollowup.findMany({
      where: { clientId, coachMembershipId: owner.id, completedAt: null },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map(followupView);
  }

  async create(context: AuthContext, clientId: string, input: CreateClientFollowup): Promise<ClientFollowup> {
    const owner = await this.owner(context, clientId);
    return this.prisma.$transaction(async (tx) => {
      await tx.clientFollowup.createMany({
        data: { ...input, dueDate: new Date(input.dueDate), clientId, coachMembershipId: owner.id },
        skipDuplicates: true,
      });
      const row = await tx.clientFollowup.findFirst({ where: { id: input.id, clientId, coachMembershipId: owner.id } });
      if (!row) throw new NotFoundException('Follow-up not found');
      if (row.note !== input.note || row.dueDate.toISOString().slice(0, 10) !== input.dueDate) {
        throw new ConflictException('Follow-up request already used');
      }
      return followupView(row);
    });
  }

  async complete(context: AuthContext, clientId: string, id: string): Promise<ClientFollowup> {
    const owner = await this.owner(context, clientId);
    await this.prisma.clientFollowup.updateMany({
      where: { id, clientId, coachMembershipId: owner.id, completedAt: null },
      data: { completedAt: new Date() },
    });
    const row = await this.prisma.clientFollowup.findFirst({ where: { id, clientId, coachMembershipId: owner.id } });
    if (!row) throw new NotFoundException('Follow-up not found');
    return followupView(row);
  }

  private async owner(context: AuthContext, clientId: string) {
    if (context.activeRole !== 'coach') throw new ForbiddenException('Only coaches can manage follow-ups');
    const owner = await resolveCoachMembership(context, this.prisma);
    await readActiveClient(this.prisma, owner, clientId);
    return owner;
  }
}

export function followupView(row: {
  id: string;
  clientId: string;
  dueDate: Date;
  note: string;
  completedAt: Date | null;
}): ClientFollowup {
  return {
    id: row.id,
    clientId: row.clientId,
    dueDate: row.dueDate.toISOString().slice(0, 10),
    note: row.note,
    completedAt: row.completedAt?.toISOString() ?? null,
  };
}

export function readDueClientFollowups(prisma: PrismaService, coachMembershipId: string, today: string) {
  return prisma.clientFollowup.findMany({
    where: {
      coachMembershipId,
      client: { archivedAt: null, coachMembershipId },
      completedAt: null,
      dueDate: { lte: new Date(today) },
    },
    orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
  });
}
