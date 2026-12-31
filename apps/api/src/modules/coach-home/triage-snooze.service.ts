import { Injectable, NotFoundException } from '@nestjs/common';
import { TRIAGE_SNOOZE_DAYS, type SnoozableCategory } from '@trainerpro/shared';
import type { AuthContext } from '../../common/auth-context/auth-context';
import { PrismaService } from '../../common/prisma/prisma.service';
import { resolveCoachMembership } from '../clients/infra/prisma/client.repository.prisma.ops';

type SnoozeInput = { category: SnoozableCategory; clientId: string; itemKey: string; today?: string };

@Injectable()
export class TriageSnoozeService {
  constructor(private readonly prisma: PrismaService) {}

  async snooze(context: AuthContext, input: SnoozeInput) {
    const membership = await resolveCoachMembership(context, this.prisma);
    const client = await this.prisma.client.findFirst({
      select: { id: true },
      where: { archivedAt: null, coachMembershipId: membership.id, id: input.clientId },
    });
    if (!client) throw new NotFoundException('Client not found');
    const until = new Date(`${input.today ?? new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
    until.setUTCDate(until.getUTCDate() + TRIAGE_SNOOZE_DAYS);
    const key = { category: input.category, coachMembershipId: membership.id, itemKey: input.itemKey };
    await this.prisma.triageSnooze.upsert({
      create: { ...key, clientId: input.clientId, snoozedUntil: until },
      update: { clientId: input.clientId, snoozedUntil: until },
      where: { coachMembershipId_category_itemKey: key },
    });
    return { snoozedUntil: until.toISOString().slice(0, 10) };
  }

  async undo(context: AuthContext, category: SnoozableCategory, itemKey: string) {
    const membership = await resolveCoachMembership(context, this.prisma);
    await this.prisma.triageSnooze.deleteMany({ where: { category, coachMembershipId: membership.id, itemKey } });
    return { ok: true };
  }
}

/** Claves «categoría:elemento» que siguen aplazadas en el día indicado. */
export async function readActiveSnoozes(prisma: PrismaService, coachMembershipId: string, today: string) {
  const rows = await prisma.triageSnooze.findMany({
    select: { category: true, itemKey: true },
    where: { coachMembershipId, snoozedUntil: { gt: new Date(`${today}T00:00:00.000Z`) } },
  });
  return new Set(rows.map((row) => `${row.category}:${row.itemKey}`));
}

export function withoutSnoozed<T>(
  snoozed: Set<string>,
  category: SnoozableCategory,
  rows: T[],
  keyOf: (row: T) => string,
): T[] {
  return rows.filter((row) => !snoozed.has(`${category}:${keyOf(row)}`));
}
