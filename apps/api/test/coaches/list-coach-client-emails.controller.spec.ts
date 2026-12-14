import { UnauthorizedException } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { ZodValidationPipe } from '../../src/common/zod-validation.pipe';
import { AuthTokenService } from '../../src/modules/auth/application/auth-token.service';
import { AuthGuard } from '../../src/modules/auth/presentation/guards/auth.guard';
import { RolesGuard } from '../../src/modules/auth/presentation/guards/roles.guard';
import { ActivateCoachUseCase } from '../../src/modules/coaches/application/activate-coach.usecase';
import { ArchiveCoachUseCase } from '../../src/modules/coaches/application/archive-coach.usecase';
import { CreateCoachUseCase } from '../../src/modules/coaches/application/create-coach.usecase';
import { DeactivateCoachUseCase } from '../../src/modules/coaches/application/deactivate-coach.usecase';
import { ListArchivedCoachesUseCase } from '../../src/modules/coaches/application/list-archived-coaches.usecase';
import { ListCoachClientEmailsUseCase } from '../../src/modules/coaches/application/list-coach-client-emails.usecase';
import { ListCoachesUseCase } from '../../src/modules/coaches/application/list-coaches.usecase';
import { ResetCoachPasswordUseCase } from '../../src/modules/coaches/application/reset-coach-password.usecase';
import { RestoreCoachUseCase } from '../../src/modules/coaches/application/restore-coach.usecase';
import { CoachesAdminController } from '../../src/modules/coaches/presentation/controllers/coaches-admin.controller';

const membershipId = '11111111-1111-4111-8111-111111111111';
const execute = jest.fn();

describe('admin list coach client emails', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CoachesAdminController],
      providers: [
        AuthGuard,
        RolesGuard,
        { provide: AuthTokenService, useValue: { authenticate } },
        { provide: ListCoachClientEmailsUseCase, useValue: { execute } },
        { provide: ActivateCoachUseCase, useValue: {} },
        { provide: ArchiveCoachUseCase, useValue: {} },
        { provide: CreateCoachUseCase, useValue: {} },
        { provide: DeactivateCoachUseCase, useValue: {} },
        { provide: ListArchivedCoachesUseCase, useValue: {} },
        { provide: ListCoachesUseCase, useValue: {} },
        { provide: ResetCoachPasswordUseCase, useValue: {} },
        { provide: RestoreCoachUseCase, useValue: {} },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ZodValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    execute.mockReset();
    execute.mockResolvedValue({ emails: ['ada@example.com', 'bea@example.com'] });
  });

  it('rejects a missing session, a coach, and a client', async () => {
    await request(app.getHttpServer()).get(`/coaches/${membershipId}/client-emails`).expect(401);
    await request(app.getHttpServer())
      .get(`/coaches/${membershipId}/client-emails`)
      .set('Authorization', 'Bearer coach')
      .set('x-active-role', 'coach')
      .expect(403);
    await request(app.getHttpServer())
      .get(`/coaches/${membershipId}/client-emails`)
      .set('Authorization', 'Bearer client')
      .set('x-active-role', 'client')
      .expect(403);
    expect(execute).not.toHaveBeenCalled();
  });

  it('returns only email addresses for an admin', async () => {
    const response = await request(app.getHttpServer())
      .get(`/coaches/${membershipId}/client-emails`)
      .set('Authorization', 'Bearer admin')
      .set('x-active-role', 'admin')
      .expect(200);

    expect(response.body).toEqual({ emails: ['ada@example.com', 'bea@example.com'] });
    expect(execute).toHaveBeenCalledWith('admin-uid', membershipId);
  });
});

async function authenticate(token: string): Promise<{ roles: string[]; subject: string }> {
  const users: Record<string, { roles: string[]; subject: string }> = {
    admin: { roles: ['admin'], subject: 'admin-uid' },
    client: { roles: ['client'], subject: 'client-uid' },
    coach: { roles: ['coach'], subject: 'coach-uid' },
  };
  const user = users[token];
  if (!user) {
    throw new UnauthorizedException('bad');
  }
  return user;
}
