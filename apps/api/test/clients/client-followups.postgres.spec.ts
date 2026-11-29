import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import type { PrismaService } from '../../src/common/prisma/prisma.service';
import { ClientFollowupsRepository } from '../../src/modules/client-followups/infra/client-followups.repository';
import { CoachTriageService } from '../../src/modules/coach-home/coach-triage.service';
import { sessionFixture } from '../sessions/session-transitions.fixture';

const url = process.env.TEST_SESSION_DATABASE_URL;
const postgres = url ? describe : describe.skip;
jest.setTimeout(30000);

postgres('client follow-ups', () => {
  let db: PrismaClient;
  let own: Awaited<ReturnType<typeof sessionFixture>>;
  let other: Awaited<ReturnType<typeof sessionFixture>>;
  let repo: ClientFollowupsRepository;
  const context = () => ({ ...own.context, activeRole: 'coach' as const, roles: ['coach' as const] });
  const input = () => ({ id: randomUUID(), dueDate: '2026-12-04', note: 'Revisar cómo fue el cambio de rutina' });
  beforeAll(async () => {
    const local = new URL(url!);
    if (!['localhost', '127.0.0.1', '[::1]'].includes(local.hostname)) throw new Error('Requires a local test database');
    db = new PrismaClient({ datasources: { db: { url: local.toString() } } });
    own = await sessionFixture(db);
    other = await sessionFixture(db);
    repo = new ClientFollowupsRepository(db as PrismaService);
  });
  beforeEach(async () => {
    await db.clientFollowup.deleteMany({ where: { clientId: own.client.id } });
    await db.client.update({ where: { id: own.client.id }, data: { archivedAt: null } });
  });
  afterAll(async () => {
    try {
      if (own) await own.cleanup();
      if (other) await other.cleanup();
    } finally {
      await db?.$disconnect();
    }
  });

  it('persists one follow-up on repeated concurrent submissions', async () => {
    const body = input();
    await Promise.all([repo.create(context(), own.client.id, body), repo.create(context(), own.client.id, body)]);
    expect(await repo.list(context(), own.client.id)).toEqual([expect.objectContaining(body)]);
  });
  it('rejects another coach’s client and guessed follow-up ids', async () => {
    await expect(repo.create(context(), other.client.id, input())).rejects.toThrow();
    const followup = await repo.create(context(), own.client.id, input());
    const foreign = { ...other.context, activeRole: 'coach' as const, roles: ['coach' as const] };
    await expect(repo.complete(foreign, own.client.id, followup.id)).rejects.toThrow();
    await expect(repo.list(foreign, own.client.id)).rejects.toThrow();
    await expect(repo.list(own.context, own.client.id)).rejects.toThrow('Only coaches');
  });
  it('rejects reuse of a request id for changed content', async () => {
    const body = input();
    await repo.create(context(), own.client.id, body);
    await expect(repo.create(context(), own.client.id, { ...body, note: 'Changed' })).rejects.toThrow('already used');
    expect((await repo.list(context(), own.client.id))[0]?.note).toBe(body.note);
  });
  it('exposes due and overdue follow-ups on Today and completes them idempotently', async () => {
    const body = input();
    await repo.create(context(), own.client.id, body);
    const triage = new CoachTriageService({ signalsFor: async () => [] } as never, db as PrismaService);
    expect((await triage.execute(context(), '2026-12-03')).followups).toEqual([]);
    expect((await triage.execute(context(), '2026-12-04')).followups).toEqual([expect.objectContaining(body)]);
    expect((await triage.execute(context(), '2026-12-05')).followups).toHaveLength(1);
    await Promise.all([repo.complete(context(), own.client.id, body.id), repo.complete(context(), own.client.id, body.id)]);
    expect(await repo.list(context(), own.client.id)).toEqual([]);
    expect((await triage.execute(context(), '2026-12-05')).followups).toEqual([]);
  });
  it('hides archived clients and prevents changes to their follow-ups', async () => {
    const body = input();
    await repo.create(context(), own.client.id, body);
    await db.client.update({ where: { id: own.client.id }, data: { archivedAt: new Date() } });
    await expect(repo.complete(context(), own.client.id, body.id)).rejects.toThrow();
    const triage = new CoachTriageService({ signalsFor: async () => [] } as never, db as PrismaService);
    expect((await triage.execute(context(), '2026-12-05')).followups).toEqual([]);
  });
});
