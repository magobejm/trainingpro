import { ClientProductivityService } from '../../../src/modules/clients/application/services/client-productivity.service';

const CONTEXT = { subject: 'client-uid' } as never;
const COACH_CONTEXT = { subject: 'coach-uid' } as never;
const CLIENT = { coachMembershipId: 'm1', id: 'client-1', organizationId: 'org-1' };

function buildService() {
  const tx = {
    client: { update: jest.fn().mockResolvedValue({ id: CLIENT.id }) },
    clientIntake: {
      createMany: jest.fn().mockResolvedValue({ count: 1 }),
      findUnique: jest.fn(),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      upsert: jest.fn(),
    },
    clientMeasurement: {
      create: jest.fn().mockResolvedValue({ id: 'meas-1' }),
      findFirst: jest.fn().mockResolvedValue(null),
    },
    incident: { create: jest.fn().mockResolvedValue({ id: 'inc-1' }) },
  };
  const prisma = {
    $transaction: jest.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
    client: { findFirst: jest.fn().mockResolvedValue(CLIENT) },
    organizationMember: { findFirst: jest.fn().mockResolvedValue({ id: 'm1', organizationId: 'org-1' }) },
  };
  const service = new ClientProductivityService(
    { execute: jest.fn().mockResolvedValue(CLIENT) } as never,
    { execute: jest.fn() } as never,
    {} as never,
    prisma as never,
    {} as never,
    { execute: jest.fn() } as never,
    { execute: jest.fn() } as never,
  );
  return { prisma, service, tx };
}

describe('ClientProductivityService transactions and idempotency', () => {
  it('completes intake inside $transaction and skips duplicate side effects on retry', async () => {
    const { prisma, service, tx } = buildService();
    const pendingRow = { answers: {}, clientId: CLIENT.id, completedAt: null, id: 'intake-1', status: 'PENDING' };
    const completedRow = {
      answers: { parq: { q1: true }, weightKg: 78 },
      clientId: CLIENT.id,
      completedAt: new Date('2026-12-01T10:00:00.000Z'),
      id: 'intake-1',
      status: 'COMPLETED',
    };
    tx.clientIntake.findUnique
      .mockResolvedValueOnce(pendingRow)
      .mockResolvedValueOnce(completedRow)
      .mockResolvedValueOnce(completedRow);

    const payload = { parq: { q1: true }, weightKg: 78 };
    const first = await service.saveIntake(CONTEXT, payload, true);
    expect(first).toEqual(completedRow);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.client.update).toHaveBeenCalledTimes(1);
    expect(tx.clientMeasurement.create).toHaveBeenCalledTimes(1);
    expect(tx.incident.create).toHaveBeenCalledTimes(1);

    const retry = await service.saveIntake(CONTEXT, payload, true);
    expect(retry).toEqual(completedRow);
    expect(prisma.$transaction).toHaveBeenCalledTimes(2);
    expect(tx.client.update).toHaveBeenCalledTimes(1);
    expect(tx.clientMeasurement.create).toHaveBeenCalledTimes(1);
    expect(tx.incident.create).toHaveBeenCalledTimes(1);
    expect(tx.clientIntake.updateMany).toHaveBeenCalledTimes(1);
  });

  it('creates PENDING intake via createMany(skipDuplicates) when missing and prevents concurrent double-complete', async () => {
    const { service, tx } = buildService();
    const completedRow = {
      answers: { parq: { q1: true }, weightKg: 78 },
      clientId: CLIENT.id,
      completedAt: new Date('2026-12-01T10:00:00.000Z'),
      id: 'intake-1',
      status: 'COMPLETED',
    };
    tx.clientIntake.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(completedRow);
    tx.clientIntake.updateMany.mockResolvedValueOnce({ count: 0 });

    const result = await service.saveIntake(CONTEXT, { parq: { q1: true }, weightKg: 78 }, true);
    expect(result).toEqual(completedRow);
    expect(tx.clientIntake.createMany).toHaveBeenCalledWith({
      data: [{ answers: expect.objectContaining({ weightKg: 78 }), clientId: CLIENT.id, status: 'PENDING' }],
      skipDuplicates: true,
    });
    expect(tx.client.update).not.toHaveBeenCalled();
    expect(tx.clientMeasurement.create).not.toHaveBeenCalled();
    expect(tx.incident.create).not.toHaveBeenCalled();
  });

  it('updates client.weightKg only when measuredAt >= latest measurement date', async () => {
    const { prisma, service, tx } = buildService();
    tx.clientMeasurement.findFirst.mockResolvedValueOnce({
      measuredAt: new Date('2026-12-05T10:00:00.000Z'),
    });

    await service.recordMeasurement(COACH_CONTEXT, CLIENT.id, {
      measuredAt: '2026-11-20T10:00:00.000Z',
      weightKg: 84,
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.clientMeasurement.create).toHaveBeenCalledTimes(1);
    expect(tx.client.update).not.toHaveBeenCalled();

    tx.clientMeasurement.findFirst.mockResolvedValueOnce({
      measuredAt: new Date('2026-12-05T10:00:00.000Z'),
    });
    await service.recordMeasurement(COACH_CONTEXT, CLIENT.id, {
      measuredAt: '2026-12-06T10:00:00.000Z',
      weightKg: 79.5,
    });
    expect(tx.client.update).toHaveBeenCalledWith({
      data: expect.objectContaining({ weightKg: 79.5 }),
      where: { id: CLIENT.id },
    });
  });
});
