import { ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { PrismaService } from '../../src/common/prisma/prisma.service';
import { HealthController } from '../../src/modules/health/presentation/health.controller';

describe('HealthController', () => {
  it('serves GET /health without querying Prisma', async () => {
    const prisma = { $queryRaw: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: prisma }],
    }).compile();
    const app = moduleRef.createNestApplication();
    await app.init();

    try {
      await request(app.getHttpServer())
        .get('/health')
        .expect(200, { status: 'ok', capabilities: { routineHandoffPreview: true, routineVersions: true } });
      expect(prisma.$queryRaw).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it('returns 200 on GET /health/ready when SELECT 1 succeeds and 503 when DB fails', async () => {
    const prisma = { $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]) };
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: prisma }],
    }).compile();
    const app = moduleRef.createNestApplication();
    await app.init();

    try {
      await request(app.getHttpServer()).get('/health/ready').expect(200, { status: 'ready' });
      expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);

      prisma.$queryRaw.mockRejectedValueOnce(new Error('connection refused'));
      await request(app.getHttpServer()).get('/health/ready').expect(503);
    } finally {
      await app.close();
    }
  });

  it('throws ServiceUnavailableException when PrismaService is omitted', async () => {
    await expect(new HealthController().getReady()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
