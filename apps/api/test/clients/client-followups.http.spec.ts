import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { AuthGuard } from '../../src/modules/auth/presentation/guards/auth.guard';
import { ClientFollowupsController } from '../../src/modules/client-followups/presentation/client-followups.controller';
import { ClientFollowupsRepository } from '../../src/modules/client-followups/infra/client-followups.repository';

describe('client follow-ups HTTP', () => {
  let app: INestApplication;
  const clientId = randomUUID();
  const followup = { id: randomUUID(), dueDate: '2026-12-04', note: 'Revisar rutina' };
  const repo = {
    create: jest.fn(async () => followup),
    list: jest.fn(async () => []),
    complete: jest.fn(async () => followup),
  };
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [ClientFollowupsController],
      providers: [{ provide: ClientFollowupsRepository, useValue: repo }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = module.createNestApplication();
    app.use((req: { user?: unknown }, _res: unknown, next: () => void) => {
      req.user = { subject: 'coach-test', roles: ['coach', 'client', 'admin'] };
      next();
    });
    await app.init();
  });
  afterAll(async () => {
    await app?.close();
  });

  it('creates, lists and completes through the coach entry points', async () => {
    await request(app.getHttpServer())
      .post(`/clients/${clientId}/followups`)
      .set('X-Active-Role', 'coach')
      .send(followup)
      .expect(201);
    await request(app.getHttpServer()).get(`/clients/${clientId}/followups`).set('X-Active-Role', 'coach').expect(200, []);
    await request(app.getHttpServer())
      .post(`/clients/${clientId}/followups/${followup.id}/complete`)
      .set('X-Active-Role', 'coach')
      .expect(201);
    expect(repo.create).toHaveBeenCalledWith(expect.objectContaining({ activeRole: 'coach' }), clientId, followup);
  });
  it.each(['client', 'admin'])('rejects the %s role', async (role) => {
    await request(app.getHttpServer()).get(`/clients/${clientId}/followups`).set('X-Active-Role', role).expect(403);
  });
  it('validates dates, note and identifiers at the boundary', async () => {
    await request(app.getHttpServer())
      .post(`/clients/${clientId}/followups`)
      .set('X-Active-Role', 'coach')
      .send({ ...followup, dueDate: '2026-02-30' })
      .expect(400);
    await request(app.getHttpServer())
      .post(`/clients/${clientId}/followups`)
      .set('X-Active-Role', 'coach')
      .send({ ...followup, note: ' ' })
      .expect(400);
    await request(app.getHttpServer()).get('/clients/invalid/followups').set('X-Active-Role', 'coach').expect(400);
  });
});
