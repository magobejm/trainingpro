import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { HttpErrorFilter } from '../../src/common/logging/http-error.filter';
import { ZodValidationPipe } from '../../src/common/zod-validation.pipe';
import { AuthGuard } from '../../src/modules/auth/presentation/guards/auth.guard';
import { RolesGuard } from '../../src/modules/auth/presentation/guards/roles.guard';
import { ArchiveClientUseCase } from '../../src/modules/clients/application/use-cases/archive-client.usecase';
import { CreateClientProgressPhotoUseCase } from '../../src/modules/clients/application/use-cases/create-client-progress-photo.usecase';
import { CreateClientUseCase } from '../../src/modules/clients/application/use-cases/create-client.usecase';
import { DeleteClientProgressPhotoUseCase } from '../../src/modules/clients/application/use-cases/delete-client-progress-photo.usecase';
import { GetClientManagementSectionsUseCase } from '../../src/modules/clients/application/use-cases/get-client-management-sections.usecase';
import { GetClientUseCase } from '../../src/modules/clients/application/use-cases/get-client.usecase';
import { ListClientMeasurementsUseCase } from '../../src/modules/clients/application/use-cases/list-client-measurements.usecase';
import { ListClientObjectivesUseCase } from '../../src/modules/clients/application/use-cases/list-client-objectives.usecase';
import { ListClientProgressPhotosUseCase } from '../../src/modules/clients/application/use-cases/list-client-progress-photos.usecase';
import { ListClientTimelineUseCase } from '../../src/modules/clients/application/use-cases/list-client-timeline.usecase';
import { ListClientWellnessUseCase } from '../../src/modules/clients/application/use-cases/list-client-wellness.usecase';
import { ListClientsUseCase } from '../../src/modules/clients/application/use-cases/list-clients.usecase';
import { ResetClientPasswordUseCase } from '../../src/modules/clients/application/use-cases/reset-client-password.usecase';
import { RestoreClientUseCase } from '../../src/modules/clients/application/use-cases/restore-client.usecase';
import { SaveClientManagementSectionsUseCase } from '../../src/modules/clients/application/use-cases/save-client-management-sections.usecase';
import { SetClientProgressPhotoArchivedUseCase } from '../../src/modules/clients/application/use-cases/set-client-progress-photo-archived.usecase';
import { UpdateClientUseCase } from '../../src/modules/clients/application/use-cases/update-client.usecase';
import { UploadClientAvatarUseCase } from '../../src/modules/clients/application/use-cases/upload-client-avatar.usecase';
import { UploadClientProgressPhotoUseCase } from '../../src/modules/clients/application/use-cases/upload-client-progress-photo.usecase';
import { ClientRepositoryPrisma } from '../../src/modules/clients/infra/prisma/client.repository.prisma';
import { ClientsController } from '../../src/modules/clients/presentation/controllers/clients.controller';
import { ClientOwnershipGuard } from '../../src/modules/clients/presentation/guards/client-ownership.guard';
import { FILE_STORAGE } from '../../src/modules/files/domain/file-storage.port';
import { PrivateMediaUrlSigner } from '../../src/modules/files/domain/private-media-url-signer';
import { mapClientFromSeed } from './helpers/client-fixtures';

function buildClient(id = 'client-1') {
  return {
    ...mapClientFromSeed({ coach: '1', id })!,
    avatarUrl: null,
    lastActivityAt: null,
    trainingPlan: null,
  };
}

async function createClientsTestApp(listClientsUseCase: {
  execute: jest.Mock;
  executeArchivedPage: jest.Mock;
  executePage: jest.Mock;
}): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    controllers: [ClientsController],
    providers: [
      { provide: ArchiveClientUseCase, useValue: {} },
      { provide: CreateClientProgressPhotoUseCase, useValue: {} },
      { provide: CreateClientUseCase, useValue: {} },
      { provide: DeleteClientProgressPhotoUseCase, useValue: {} },
      { provide: GetClientUseCase, useValue: {} },
      { provide: GetClientManagementSectionsUseCase, useValue: {} },
      { provide: ListClientMeasurementsUseCase, useValue: {} },
      { provide: ListClientProgressPhotosUseCase, useValue: {} },
      { provide: ListClientsUseCase, useValue: listClientsUseCase },
      { provide: ListClientTimelineUseCase, useValue: {} },
      { provide: ListClientWellnessUseCase, useValue: {} },
      { provide: ListClientObjectivesUseCase, useValue: {} },
      { provide: ResetClientPasswordUseCase, useValue: {} },
      { provide: RestoreClientUseCase, useValue: {} },
      { provide: SaveClientManagementSectionsUseCase, useValue: {} },
      { provide: SetClientProgressPhotoArchivedUseCase, useValue: {} },
      { provide: UpdateClientUseCase, useValue: {} },
      { provide: UploadClientAvatarUseCase, useValue: {} },
      { provide: UploadClientProgressPhotoUseCase, useValue: {} },
      { provide: FILE_STORAGE, useValue: { resolveUrl: (path: string) => path } },
      { provide: PrivateMediaUrlSigner, useValue: { sign: (path: string) => path } },
    ],
  })
    .overrideGuard(AuthGuard)
    .useValue({ canActivate: () => true })
    .overrideGuard(RolesGuard)
    .useValue({ canActivate: () => true })
    .overrideGuard(ClientOwnershipGuard)
    .useValue({ canActivate: () => true })
    .compile();

  const app = moduleRef.createNestApplication();
  app.use((req: { activeRole?: string; user?: unknown }, _res: unknown, next: () => void) => {
    req.activeRole = 'coach';
    req.user = { roles: ['coach'], subject: 'coach-uid' };
    next();
  });
  app.useGlobalPipes(new ZodValidationPipe());
  app.useGlobalFilters(new HttpErrorFilter());
  await app.init();
  return app;
}

describe('GET /clients total count', () => {
  let app: INestApplication;
  const listClientsUseCase = {
    execute: jest.fn(),
    executeArchivedPage: jest.fn(),
    executePage: jest.fn(),
  };

  beforeAll(async () => {
    app = await createClientsTestApp(listClientsUseCase);
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns total from executePage on paginated GET /clients', async () => {
    listClientsUseCase.executePage.mockResolvedValue({
      items: [buildClient('client-1')],
      nextCursor: 'cursor-1',
      total: 42,
    });

    const response = await request(app.getHttpServer()).get('/clients?limit=1').set('X-Active-Role', 'coach').expect(200);

    expect(response.body).toMatchObject({ nextCursor: 'cursor-1', total: 42 });
    expect(response.body.items).toHaveLength(1);
    expect(listClientsUseCase.executePage).toHaveBeenCalledWith(
      expect.objectContaining({ activeRole: 'coach', subject: 'coach-uid' }),
      expect.objectContaining({ limit: 1 }),
    );
  });

  it('returns total: 0 when paginated GET /clients has no matching items', async () => {
    listClientsUseCase.executePage.mockResolvedValue({ items: [], nextCursor: null, total: 0 });

    const response = await request(app.getHttpServer()).get('/clients?limit=30').set('X-Active-Role', 'coach').expect(200);

    expect(response.body).toEqual({ items: [], nextCursor: null, total: 0 });
  });

  it('omits total on unpaginated GET /clients', async () => {
    listClientsUseCase.execute.mockResolvedValue([buildClient('client-1')]);

    const response = await request(app.getHttpServer()).get('/clients').set('X-Active-Role', 'coach').expect(200);

    expect(response.body.items).toHaveLength(1);
    expect(response.body).not.toHaveProperty('total');
  });

  it('computes total in ClientRepositoryPrisma.listClientsPage even when visible page is empty', async () => {
    const tx = {
      $queryRaw: jest
        .fn()
        .mockResolvedValueOnce([{ total: 7 }])
        .mockResolvedValueOnce([]),
    };
    const prisma = {
      organizationMember: {
        findFirst: jest.fn().mockResolvedValue({ id: '11111111-1111-4111-8111-111111111111', organizationId: 'org-1' }),
      },
      $transaction: jest.fn(async (cb: (txClient: typeof tx) => Promise<unknown>) => cb(tx)),
    };
    const repo = new ClientRepositoryPrisma(prisma as never);

    const page = await repo.listClientsPage({ activeRole: 'coach', subject: 'coach-uid' } as never, {
      limit: 30,
      sort: 'name',
    });

    expect(page).toEqual({ items: [], nextCursor: null, total: 7 });
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'RepeatableRead' });
  });
});
