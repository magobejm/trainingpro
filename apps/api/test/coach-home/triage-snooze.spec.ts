import { NotFoundException } from '@nestjs/common';
import { TriageSnoozeService, withoutSnoozed } from '../../src/modules/coach-home/triage-snooze.service';
import type { AuthContext } from '../../src/common/auth-context/auth-context';

jest.mock('../../src/modules/clients/infra/prisma/client.repository.prisma.ops', () => ({
  resolveCoachMembership: jest.fn().mockResolvedValue({ id: 'coach-1' }),
}));

const context = {} as AuthContext;

function setup(client: null | { id: string } = { id: 'client-1' }) {
  const prisma = {
    client: { findFirst: jest.fn().mockResolvedValue(client) },
    triageSnooze: { deleteMany: jest.fn(), upsert: jest.fn() },
  };
  return { prisma, service: new TriageSnoozeService(prisma as never) };
}

describe('triage snooze', () => {
  it('hides an item for seven days from the coach local day', async () => {
    const { prisma, service } = setup();
    await expect(
      service.snooze(context, { category: 'nutrition', clientId: 'client-1', itemKey: 'client-1', today: '2026-12-29' }),
    ).resolves.toEqual({ snoozedUntil: '2027-01-05' });
    expect(prisma.triageSnooze.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          coachMembershipId_category_itemKey: { category: 'nutrition', coachMembershipId: 'coach-1', itemKey: 'client-1' },
        },
      }),
    );
  });

  it('refuses a client that belongs to another coach', async () => {
    const { prisma, service } = setup(null);
    await expect(
      service.snooze(context, { category: 'nutrition', clientId: 'other', itemKey: 'other' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.triageSnooze.upsert).not.toHaveBeenCalled();
  });

  it('undoes only the coach own snooze', async () => {
    const { prisma, service } = setup();
    await service.undo(context, 'reports', 'report-1');
    expect(prisma.triageSnooze.deleteMany).toHaveBeenCalledWith({
      where: { category: 'reports', coachMembershipId: 'coach-1', itemKey: 'report-1' },
    });
  });

  it('filters snoozed items by category and key', () => {
    const snoozed = new Set(['nutrition:a']);
    expect(withoutSnoozed(snoozed, 'nutrition', [{ clientId: 'a' }, { clientId: 'b' }], (row) => row.clientId)).toEqual([
      { clientId: 'b' },
    ]);
  });
});
