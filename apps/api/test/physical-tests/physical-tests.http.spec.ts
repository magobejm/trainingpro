import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { HttpErrorFilter } from '../../src/common/logging/http-error.filter';
import { ZodValidationPipe } from '../../src/common/zod-validation.pipe';
import { AuthGuard } from '../../src/modules/auth/presentation/guards/auth.guard';
import { PhysicalTestsService } from '../../src/modules/physical-tests/application/physical-tests.service';
import { PhysicalTestsController } from '../../src/modules/physical-tests/presentation/controllers/physical-tests.controller';

describe('PhysicalTestsController HTTP param validation', () => {
  let app: INestApplication;
  const clientId = randomUUID();
  const scheduleId = randomUUID();
  const service = {
    archiveScheduleForCoach: jest.fn().mockResolvedValue(undefined),
    assignTestForCoach: jest.fn(),
    listCatalog: jest.fn().mockResolvedValue([]),
    listClientAssignmentsForCoach: jest.fn().mockResolvedValue([]),
    listSchedulesForCoach: jest.fn().mockResolvedValue([]),
    recordResultForCoach: jest.fn(),
    scheduleTestForCoach: jest.fn().mockResolvedValue({ id: scheduleId }),
    unassignTestForCoach: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [PhysicalTestsController],
      providers: [{ provide: PhysicalTestsService, useValue: service }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = moduleRef.createNestApplication();
    app.use((req: { user?: unknown }, _res: unknown, next: () => void) => {
      req.user = { roles: ['coach'], subject: 'coach-uid' };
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
    await request(app.getHttpServer()).get('/clients/not-a-uuid/physical-tests').set('X-Active-Role', 'coach').expect(400);
    await request(app.getHttpServer())
      .get('/clients/not-a-uuid/physical-test-schedules')
      .set('X-Active-Role', 'coach')
      .expect(400);
    await request(app.getHttpServer())
      .post('/clients/not-a-uuid/physical-test-schedules')
      .set('X-Active-Role', 'coach')
      .send({ date: '2026-12-01', physicalTestId: randomUUID() })
      .expect(400);
    await request(app.getHttpServer())
      .delete(`/clients/not-a-uuid/physical-test-schedules/${scheduleId}`)
      .set('X-Active-Role', 'coach')
      .expect(400);
    await request(app.getHttpServer())
      .delete(`/clients/${clientId}/physical-test-schedules/not-a-uuid`)
      .set('X-Active-Role', 'coach')
      .expect(400);

    await request(app.getHttpServer())
      .get(`/clients/${clientId}/physical-tests`)
      .set('X-Active-Role', 'coach')
      .expect(200, []);
    await request(app.getHttpServer())
      .delete(`/clients/${clientId}/physical-test-schedules/${scheduleId}`)
      .set('X-Active-Role', 'coach')
      .expect(200, { success: true });
    expect(service.archiveScheduleForCoach).toHaveBeenCalledWith(
      expect.objectContaining({ activeRole: 'coach' }),
      clientId,
      scheduleId,
    );
  });
});
