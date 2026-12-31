import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import type { PrismaService } from '../../src/common/prisma/prisma.service';
import { claimClientSeat, releaseClientSeat } from '../../src/modules/clients/infra/prisma/client.repository.prisma.ops';
import { OrgMetricsService } from '../../src/modules/org/application/org-metrics.service';

const names = { resolve: async () => null } as never;

const url = process.env.TEST_SESSION_DATABASE_URL;
const postgres = url ? describe : describe.skip;
jest.setTimeout(30000);

postgres('monthly billing peak against PostgreSQL', () => {
  let db: PrismaClient;
  let organizationId: string;
  let userId: string;
  const uid = randomUUID();
  const today = new Date(new Date().toISOString().slice(0, 10));
  const peak = () => db.billingSnapshot.findUniqueOrThrow({ where: { organizationId_day: { organizationId, day: today } } });
  const claim = () => db.$transaction((tx) => claimClientSeat(tx, organizationId));
  const release = () => db.$transaction((tx) => releaseClientSeat(tx, organizationId));

  beforeAll(async () => {
    const local = new URL(url!);
    if (!['localhost', '127.0.0.1', '[::1]'].includes(local.hostname)) throw new Error('Requires a local test database');
    db = new PrismaClient({ datasources: { db: { url: local.toString() } } });
    organizationId = (await db.organization.create({ data: { name: 'Billing peak ' + uid } })).id;
    userId = (await db.user.create({ data: { email: uid + '@example.test', supabaseUid: uid } })).id;
    await db.organizationMember.create({ data: { organizationId, userId, role: 'ADMIN' } });
    await db.organizationSubscription.create({ data: { organizationId, clientLimit: 20, activeClientCount: 10 } });
  });

  beforeEach(async () => {
    await db.billingSnapshot.deleteMany({ where: { organizationId } });
    await db.organizationSubscription.update({
      where: { organizationId },
      data: { clientLimit: 20, activeClientCount: 10 },
    });
  });

  afterAll(async () => {
    try {
      if (organizationId) await db.organization.delete({ where: { id: organizationId } });
      if (userId) await db.user.delete({ where: { id: userId } });
    } finally {
      await db?.$disconnect();
    }
  });

  it('keeps 12 after 10 → 12 → 10 without opening administration', async () => {
    await claim();
    await claim();
    await release();
    await release();
    expect((await peak()).activeClientCount).toBe(12);
    expect((await db.organizationSubscription.findUniqueOrThrow({ where: { organizationId } })).activeClientCount).toBe(10);
  });

  it('captures the existing count before the first archive', async () => {
    await release();
    expect((await peak()).activeClientCount).toBe(10);
  });

  it('serializes concurrent claims and releases without losing the peak', async () => {
    await Promise.all([claim(), claim()]);
    await Promise.all([release(), release()]);
    expect((await peak()).activeClientCount).toBe(12);
  });

  it('rolls back the peak when client creation fails and rejects a full subscription', async () => {
    await expect(
      db.$transaction(async (tx) => {
        await claimClientSeat(tx, organizationId);
        throw new Error('Client creation failed');
      }),
    ).rejects.toThrow('Client creation failed');
    await db.organizationSubscription.update({ where: { organizationId }, data: { clientLimit: 10 } });
    await expect(claim()).rejects.toThrow('Client limit reached');
    expect(await db.billingSnapshot.count({ where: { organizationId } })).toBe(0);
  });

  it('preserves the peak during concurrent administration reads with lower counts', async () => {
    await claim();
    await claim();
    const metrics = new OrgMetricsService(db as PrismaService, names);
    const results = await Promise.all([metrics.billingEstimate(uid), metrics.billingEstimate(uid)]);
    expect(results.map((result) => result.peakActiveClients)).toEqual([12, 12]);
    expect((await peak()).activeClientCount).toBe(12);
  });

  it('reconciles a drifted seat counter with the real client count', async () => {
    const metrics = new OrgMetricsService(db as PrismaService, names);
    await expect(metrics.reconcileSeatCounter(organizationId)).resolves.toBe(0);
    expect((await db.organizationSubscription.findUniqueOrThrow({ where: { organizationId } })).activeClientCount).toBe(0);
  });

  it('keeps the previous month separate from the current month', async () => {
    const previousMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0));
    await db.billingSnapshot.create({ data: { organizationId, day: previousMonth, activeClientCount: 30 } });
    await claim();
    expect((await new OrgMetricsService(db as PrismaService, names).billingEstimate(uid)).peakActiveClients).toBe(11);
  });
});
