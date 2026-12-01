import { BadRequestException } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { AuthGuard } from '../../src/modules/auth/presentation/guards/auth.guard';
import { RolesGuard } from '../../src/modules/auth/presentation/guards/roles.guard';
import { FILE_STORAGE } from '../../src/modules/files/domain/file-storage.port';
import { PrivateMediaUrlSigner } from '../../src/modules/files/domain/private-media-url-signer';
import { HealthController } from '../../src/modules/health/presentation/health.controller';
import { IntegrationsService } from '../../src/modules/integrations/integrations.service';
import { PublicIntegrationsController } from '../../src/modules/integrations/integrations.controller';
import { UploadLibraryMediaImageUseCase } from '../../src/modules/library/application/use-cases/upload-library-media-image.usecase';
import { LibraryMediaController } from '../../src/modules/library/presentation/controllers/library-media.controller';

describe('API security hardening', () => {
  it('enforces @Throttle on decorated routes while skipping @SkipThrottle on HealthController', async () => {
    const enqueueWebhook = jest.fn().mockResolvedValue({ status: 'accepted' });
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController, PublicIntegrationsController],
      imports: [ThrottlerModule.forRoot([{ limit: 180, name: 'default', ttl: 60_000 }])],
      providers: [
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: IntegrationsService, useValue: { callback: jest.fn(), enqueueWebhook } },
      ],
    }).compile();
    const app = moduleRef.createNestApplication();
    await app.init();

    for (let i = 0; i < 30; i += 1) {
      await request(app.getHttpServer())
        .post('/integrations/webhooks/strava')
        .send({ payload: {}, type: 'event' })
        .expect(201);
    }
    await request(app.getHttpServer())
      .post('/integrations/webhooks/strava')
      .send({ payload: {}, type: 'event' })
      .expect(429);

    for (let i = 0; i < 5; i += 1) {
      await request(app.getHttpServer()).get('/health').expect(200);
    }

    await app.close();
  });

  it('enforces Multer fileSize and files: 1 limits on FileInterceptor endpoints', async () => {
    const execute = jest.fn().mockResolvedValue({ imageUrl: 'https://cdn.example/a.png' });
    const moduleRef = await Test.createTestingModule({
      controllers: [LibraryMediaController],
      providers: [
        { provide: UploadLibraryMediaImageUseCase, useValue: { execute } },
        { provide: FILE_STORAGE, useValue: {} },
        { provide: PrivateMediaUrlSigner, useValue: {} },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    const app = moduleRef.createNestApplication();
    app.use((req: Record<string, unknown>, _res: unknown, next: () => void) => {
      req.activeRole = 'coach';
      req.user = { email: 'c@x.com', roles: ['coach'], subject: 'u1' };
      next();
    });
    await app.init();

    await request(app.getHttpServer())
      .post('/library/media-image')
      .attach('file', Buffer.alloc(1_000_001, 1), 'too-big.png')
      .expect(413);

    await request(app.getHttpServer())
      .post('/library/media-image')
      .attach('file', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), 'a.png')
      .attach('file', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), 'b.png')
      .expect(400);

    expect(execute).not.toHaveBeenCalled();
    await app.close();
  });

  it('rejects spoofed library media images before uploading to storage', async () => {
    const storage = { getPublicUrl: jest.fn((p: string) => p), upload: jest.fn() };
    const prisma = { organizationMember: { findFirst: jest.fn().mockResolvedValue({ id: 'coach-1' }) } };
    const useCase = new UploadLibraryMediaImageUseCase(storage as never, prisma as never);

    await expect(
      useCase.execute(
        { activeRole: 'coach', email: 'c@x.com', roles: ['coach'], subject: 'u1' },
        {
          buffer: Buffer.from('<html>not-png</html>'),
          mimetype: 'image/png',
          originalname: 'fake.png',
          size: 20,
        },
      ),
    ).rejects.toThrow(BadRequestException);
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it('rejects webhook calls with missing or invalid secret in IntegrationsService', async () => {
    const prev = process.env.CRON_SECRET;
    process.env.CRON_SECRET = 'expected-secret';
    try {
      const prisma = { integrationEvent: { create: jest.fn() } };
      const service = new IntegrationsService({} as never, prisma as never);
      await expect(service.enqueueWebhook('strava', 'event', {}, undefined)).rejects.toThrow(BadRequestException);
      await expect(service.enqueueWebhook('strava', 'event', {}, 'wrong')).rejects.toThrow(BadRequestException);
      await expect(service.enqueueWebhook('strava', 'event', {}, 'expected-secret')).resolves.toEqual({
        status: 'accepted',
      });
      expect(prisma.integrationEvent.create).toHaveBeenCalledTimes(1);
    } finally {
      if (prev === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = prev;
    }
  });
});
