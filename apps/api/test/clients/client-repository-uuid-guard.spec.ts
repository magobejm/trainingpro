import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { HttpErrorFilter } from '../../src/common/logging/http-error.filter';
import { PrismaService } from '../../src/common/prisma/prisma.service';
import { AuthGuard } from '../../src/modules/auth/presentation/guards/auth.guard';
import { ClientAccessPolicy } from '../../src/modules/clients/domain/policies/client-access.policy';
import { ClientRepositoryPrisma } from '../../src/modules/clients/infra/prisma/client.repository.prisma';
import { ClientRoutineColorsService } from '../../src/modules/clients/application/services/client-routine-colors.service';
import { ClientRoutineColorsController } from '../../src/modules/clients/presentation/controllers/client-routine-colors.controller';
import { ClientRoutineHistoryController } from '../../src/modules/clients/presentation/controllers/client-routine-history.controller';
import { ClientOwnershipGuard } from '../../src/modules/clients/presentation/guards/client-ownership.guard';

const VALID_UUID = '11111111-1111-4111-8111-111111111111';

describe('ClientRepositoryPrisma.canCoachAccessClient UUID validation', () => {
  it('throws BadRequestException on malformed UUID before querying Prisma', async () => {
    const findFirst = jest.fn();
    const repo = new ClientRepositoryPrisma({ client: { findFirst } } as never);

    await expect(repo.canCoachAccessClient('coach-uid', 'not-a-uuid')).rejects.toBeInstanceOf(BadRequestException);
    expect(findFirst).not.toHaveBeenCalled();

    findFirst.mockResolvedValueOnce({ id: VALID_UUID });
    await expect(repo.canCoachAccessClient('coach-uid', VALID_UUID)).resolves.toBe(true);
    expect(findFirst).toHaveBeenCalledTimes(1);
  });

  it('returns 400 instead of 500 on malformed :clientId behind ClientOwnershipGuard', async () => {
    const prisma = { client: { findFirst: jest.fn() } };
    const repo = new ClientRepositoryPrisma(prisma as never);
    const moduleRef = await Test.createTestingModule({
      controllers: [ClientRoutineHistoryController, ClientRoutineColorsController],
      providers: [
        ClientOwnershipGuard,
        { provide: ClientAccessPolicy, useValue: new ClientAccessPolicy(repo) },
        { provide: ClientRoutineColorsService, useValue: { list: jest.fn().mockResolvedValue([]), save: jest.fn() } },
        { provide: PrismaService, useValue: prisma },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    const app = moduleRef.createNestApplication();
    app.use((req: { user?: unknown }, _res: unknown, next: () => void) => {
      req.user = { roles: ['coach'], subject: 'coach-uid' };
      next();
    });
    app.useGlobalFilters(new HttpErrorFilter());
    await app.init();

    try {
      await request(app.getHttpServer())
        .get('/clients/not-a-uuid/routine-assignments')
        .set('X-Active-Role', 'coach')
        .expect(400);
      await request(app.getHttpServer())
        .get('/clients/not-a-uuid/routine-assignments/current')
        .set('X-Active-Role', 'coach')
        .expect(400);
      await request(app.getHttpServer())
        .get('/clients/not-a-uuid/routine-day-colors')
        .set('X-Active-Role', 'coach')
        .expect(400);
      expect(prisma.client.findFirst).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });
});
