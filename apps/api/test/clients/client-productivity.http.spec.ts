import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { HttpErrorFilter } from '../../src/common/logging/http-error.filter';
import { ZodValidationPipe } from '../../src/common/zod-validation.pipe';
import { AuthGuard } from '../../src/modules/auth/presentation/guards/auth.guard';
import { ClientProductivityService } from '../../src/modules/clients/application/services/client-productivity.service';
import { ClientProductivityController } from '../../src/modules/clients/presentation/controllers/client-productivity.controller';

describe('ClientProductivityController HTTP validation', () => {
  let app: INestApplication;
  const clientId = randomUUID();
  const reportId = randomUUID();
  const service = {
    bulk: jest.fn(),
    readClientIntake: jest.fn().mockResolvedValue({ status: 'PENDING' }),
    readMyIntake: jest.fn(),
    recordMeasurement: jest.fn().mockResolvedValue({ id: randomUUID() }),
    reviewReport: jest.fn().mockResolvedValue({ id: reportId }),
    saveCheckin: jest.fn(),
    saveIntake: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ClientProductivityController],
      providers: [{ provide: ClientProductivityService, useValue: service }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = moduleRef.createNestApplication();
    app.use((req: { user?: unknown }, _res: unknown, next: () => void) => {
      req.user = { roles: ['coach', 'client'], subject: 'coach-uid' };
      next();
    });
    app.useGlobalPipes(new ZodValidationPipe());
    app.useGlobalFilters(new HttpErrorFilter());
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('rejects malformed UUID params with 400 and accepts valid UUIDs', async () => {
    await request(app.getHttpServer()).get('/clients/bad-id/intake').set('X-Active-Role', 'coach').expect(400);
    await request(app.getHttpServer())
      .post('/clients/bad-id/measurements')
      .set('X-Active-Role', 'coach')
      .send({ measuredAt: '2026-12-01T10:00:00.000Z', weightKg: 75 })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/clients/bad-id/weekly-reports/${reportId}/review`)
      .set('X-Active-Role', 'coach')
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/clients/${clientId}/weekly-reports/bad-report/review`)
      .set('X-Active-Role', 'coach')
      .expect(400);

    await request(app.getHttpServer()).get(`/clients/${clientId}/intake`).set('X-Active-Role', 'coach').expect(200);
    await request(app.getHttpServer())
      .patch(`/clients/${clientId}/weekly-reports/${reportId}/review`)
      .set('X-Active-Role', 'coach')
      .expect(200, { id: reportId });
    expect(service.reviewReport).toHaveBeenCalledWith(expect.objectContaining({ activeRole: 'coach' }), clientId, reportId);
  });

  it('returns 400 when bulk payload fails Zod .parse() inside controller', async () => {
    await request(app.getHttpServer())
      .post('/clients/bulk')
      .set('X-Active-Role', 'coach')
      .send({ action: { action: 'broadcastMessage', message: ' ' }, clientIds: ['not-uuid'] })
      .expect(400);
  });
});
