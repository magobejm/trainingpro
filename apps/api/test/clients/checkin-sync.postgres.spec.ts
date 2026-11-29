import { PrismaClient } from '@prisma/client';
import type { PrismaService } from '../../src/common/prisma/prisma.service';
import { ClientProductivityService } from '../../src/modules/clients/application/services/client-productivity.service';
import { CoachTriageService } from '../../src/modules/coach-home/coach-triage.service';
import { sessionFixture } from '../sessions/session-transitions.fixture';

const url = process.env.TEST_SESSION_DATABASE_URL;
const postgres = url ? describe : describe.skip;
jest.setTimeout(30000);

postgres('check-in delivery to Today', () => {
  let db: PrismaClient;
  let fixture: Awaited<ReturnType<typeof sessionFixture>>;

  beforeAll(async () => {
    const local = new URL(url!);
    if (!['localhost', '127.0.0.1', '[::1]'].includes(local.hostname)) throw new Error('Requires a local test database');
    db = new PrismaClient({ datasources: { db: { url: local.toString() } } });
    fixture = await sessionFixture(db);
  });

  afterAll(async () => {
    try {
      if (fixture) {
        await db.dailyCheckin.deleteMany({ where: { clientId: fixture.client.id } });
        await fixture.cleanup();
      }
    } finally {
      await db?.$disconnect();
    }
  });

  it('keeps a single record on redelivery and exposes concerning scores without creating a chat message', async () => {
    const messages = { execute: jest.fn() };
    const service = new ClientProductivityService(
      { execute: async () => fixture.client } as never,
      messages as never,
      {} as never,
      db as PrismaService,
      {} as never,
      {} as never,
      {} as never,
    );
    const date = new Date().toISOString().slice(0, 10);
    const scores = { date, sleep: 2, motivation: 2, recovery: 2 };
    await service.saveCheckin(fixture.context, scores);
    await service.saveCheckin(fixture.context, scores);
    expect(await db.dailyCheckin.count({ where: { clientId: fixture.client.id } })).toBe(1);
    const triage = new CoachTriageService({ signalsFor: async () => [] } as never, db as PrismaService);
    const today = await triage.execute({ ...fixture.context, activeRole: 'coach', roles: ['coach'] });
    expect(today.mood).toEqual([
      expect.objectContaining({ clientId: fixture.client.id, sleep: 2, motivation: 2, recovery: 2 }),
    ]);
    expect(today.chat).toEqual([]);
    expect(messages.execute).not.toHaveBeenCalled();
    expect(await db.chatMessage.count({ where: { thread: { clientId: fixture.client.id } } })).toBe(0);
  });
});
