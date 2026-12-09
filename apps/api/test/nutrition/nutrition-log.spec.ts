import { BadRequestException } from '@nestjs/common';
import { PrivateMediaUrlSigner } from '../../src/modules/files/domain/private-media-url-signer';
import { NutritionLogService } from '../../src/modules/nutrition/application/nutrition-log.service';
import { NutritionLogRepository } from '../../src/modules/nutrition/infra/prisma/nutrition-log.repository';

const clientContext = { activeRole: 'client' as const, email: 'ana@example.com', roles: ['client' as const], subject: 'u1' };

describe('NutritionLogRepository.save photoPath validation', () => {
  const prisma = {
    client: { findFirst: jest.fn() },
    nutritionMealLog: { upsert: jest.fn() },
    nutritionPlan: { findFirst: jest.fn() },
  };
  let repo: NutritionLogRepository;

  beforeEach(() => {
    prisma.client.findFirst.mockReset().mockResolvedValue({ id: 'client-1', organizationId: 'org-1' });
    prisma.nutritionPlan.findFirst.mockReset().mockResolvedValue({ id: 'plan-1' });
    prisma.nutritionMealLog.upsert.mockReset().mockImplementation(async ({ create }) => ({ id: 'log-1', ...create }));
    repo = new NutritionLogRepository(prisma as never);
  });

  it('normalizes and stores valid meal photoPath for the owning client', async () => {
    await repo.save(clientContext, {
      date: '2026-12-01',
      mealKey: 'lunch',
      mealName: 'Lunch',
      photoPath: '/clients/nutrition/client-1/meal.jpg',
      planId: 'plan-1',
      status: 'DONE',
    });

    expect(prisma.nutritionMealLog.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ photoPath: 'clients/nutrition/client-1/meal.jpg' }),
        update: expect.objectContaining({ photoPath: 'clients/nutrition/client-1/meal.jpg' }),
      }),
    );
  });

  it.each([
    'clients/nutrition/client-2/meal.jpg',
    'clients/avatars/client-1/avatar.jpg',
    'clients/nutrition/client-1/../client-2/meal.jpg',
    'library/images/meal.jpg',
  ])('rejects invalid or cross-tenant photoPath %s', async (badPath) => {
    await expect(
      repo.save(clientContext, {
        date: '2026-12-01',
        mealKey: 'lunch',
        mealName: 'Lunch',
        photoPath: badPath,
        planId: 'plan-1',
        status: 'DONE',
      }),
    ).rejects.toThrow(new BadRequestException('Invalid meal photo path'));
    expect(prisma.nutritionMealLog.upsert).not.toHaveBeenCalled();
  });
});

describe('NutritionLogService photo signing isolation', () => {
  it('signs only meal photos belonging to the log clientId and returns null otherwise', async () => {
    const signer = new PrivateMediaUrlSigner({
      baseUrl: 'http://localhost:8080',
      now: () => 1_700_000_000_000,
      secret: 'test-secret',
      ttlSeconds: 3600,
    });
    const logs = {
      listForClient: jest.fn().mockResolvedValue([
        {
          aiEstimate: null,
          clientId: 'client-1',
          comment: null,
          date: new Date('2026-12-01T00:00:00.000Z'),
          eatenItems: null,
          id: 'log-ok',
          mealKey: 'breakfast',
          mealName: 'Breakfast',
          photoPath: 'clients/nutrition/client-1/a.jpg',
          planId: 'plan-1',
          status: 'DONE',
        },
        {
          aiEstimate: null,
          clientId: 'client-1',
          comment: null,
          date: new Date('2026-12-01T00:00:00.000Z'),
          eatenItems: null,
          id: 'log-evil',
          mealKey: 'lunch',
          mealName: 'Lunch',
          photoPath: 'clients/nutrition/client-2/secret.jpg',
          planId: 'plan-1',
          status: 'DONE',
        },
        {
          aiEstimate: null,
          clientId: 'client-1',
          comment: null,
          date: new Date('2026-12-01T00:00:00.000Z'),
          eatenItems: null,
          id: 'log-avatar',
          mealKey: 'dinner',
          mealName: 'Dinner',
          photoPath: 'clients/avatars/client-1/avatar.jpg',
          planId: 'plan-1',
          status: 'DONE',
        },
      ]),
    };
    const service = new NutritionLogService(logs as never, {} as never, signer, {} as never, {} as never);

    const views = await service.listMine(clientContext, '2026-12-01', '2026-12-01');

    expect(views[0]?.photoUrl).toContain('/files/private/clients/nutrition/client-1/a.jpg');
    expect(views[1]?.photoUrl).toBeNull();
    expect(views[2]?.photoUrl).toBeNull();
  });
});

describe('NutritionLogService magic-bytes upload validation', () => {
  const signer = new PrivateMediaUrlSigner({
    baseUrl: 'http://localhost:8080',
    now: () => 1_700_000_000_000,
    secret: 'test-secret',
    ttlSeconds: 3600,
  });

  function setup() {
    const plans = { getClientAssignedPlans: jest.fn().mockResolvedValue([{ clientId: 'client-1' }]) };
    const ai = {
      estimateMeal: jest.fn().mockResolvedValue({ caloriesKcal: 400 }),
      readLabel: jest.fn().mockResolvedValue(null),
    };
    const storage = { upload: jest.fn().mockResolvedValue({ path: 'ok' }) };
    const service = new NutritionLogService({} as never, plans as never, signer, ai as never, storage as never);
    return { ai, service, storage };
  }

  it('accepts valid JPEG meal and label photos and rejects spoofed buffers', async () => {
    const { ai, service, storage } = setup();
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);

    const meal = await service.uploadPhoto(clientContext, {
      buffer: jpeg,
      mimetype: 'image/jpeg',
      originalname: 'meal.jpg',
      size: jpeg.length,
    });
    expect(meal.photoPath).toMatch(/^clients\/nutrition\/client-1\//);
    expect(storage.upload).toHaveBeenCalledTimes(1);

    await expect(
      service.uploadPhoto(clientContext, {
        buffer: Buffer.from('<script>alert(1)</script>'),
        mimetype: 'image/png',
        originalname: 'meal.png',
        size: 25,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.foodFromLabel(clientContext, {
        buffer: Buffer.from('not-an-image'),
        mimetype: 'image/jpeg',
        size: 12,
      }),
    ).rejects.toThrow(BadRequestException);
    expect(ai.readLabel).not.toHaveBeenCalled();

    await service.foodFromLabel(clientContext, {
      buffer: jpeg,
      mimetype: 'image/jpeg',
      size: jpeg.length,
    });
    expect(ai.readLabel).toHaveBeenCalledTimes(1);
  });

  it('maps and signs each meal log once outside the per-day adherence loop', async () => {
    const signSpy = jest.spyOn(signer, 'sign');
    const plans = {
      listPlansByClient: jest.fn().mockResolvedValue([
        {
          content: {
            meals: [
              { key: 'breakfast', name: 'Breakfast' },
              { key: 'lunch', name: 'Lunch' },
            ],
          },
          createdAt: new Date('2026-12-01T00:00:00.000Z'),
          id: 'plan-1',
          type: 'LIBRE',
        },
      ]),
    };
    const logs = {
      listForCoach: jest.fn().mockResolvedValue([
        {
          aiEstimate: null,
          clientId: 'client-1',
          comment: null,
          date: new Date('2026-12-02T00:00:00.000Z'),
          eatenItems: null,
          id: 'log-1',
          mealKey: 'breakfast',
          mealName: 'Breakfast',
          photoPath: 'clients/nutrition/client-1/a.jpg',
          planId: 'plan-1',
          status: 'DONE',
        },
      ]),
    };
    const service = new NutritionLogService(logs as never, plans as never, signer, {} as never, {} as never);

    const res = await service.adherence(
      { activeRole: 'coach', email: 'c@x.com', roles: ['coach'], subject: 'c1' },
      'client-1',
      '2026-12-01',
      '2026-12-07',
    );

    expect(res.days).toHaveLength(7);
    expect(res.summary.done).toBe(1);
    expect(signSpy).toHaveBeenCalledTimes(1);
  });
});
