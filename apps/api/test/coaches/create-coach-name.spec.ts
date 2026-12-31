import { CreateCoachUseCase } from '../../src/modules/coaches/application/create-coach.usecase';
import { CoachAuthProvisionerService } from '../../src/modules/coaches/application/services/coach-auth-provisioner.service';
import { CoachAdminRepositoryPrisma } from '../../src/modules/coaches/infra/prisma/coach-admin.repository.prisma';
import { CreateCoachDto } from '../../src/modules/coaches/presentation/dto/create-coach.dto';

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
});

describe('CreateCoachDto', () => {
  it('still accepts only an email, as old app builds send', () => {
    expect(CreateCoachDto.schema.parse({ email: 'a@b.co' })).toEqual({ email: 'a@b.co' });
  });

  it('accepts trimmed optional names', () => {
    expect(CreateCoachDto.schema.parse({ email: 'a@b.co', firstName: ' Ana ', lastName: ' Ruiz ' })).toEqual({
      email: 'a@b.co',
      firstName: 'Ana',
      lastName: 'Ruiz',
    });
  });
});

describe('CreateCoachUseCase', () => {
  it('passes the name to auth and to the database', async () => {
    const repository = { createCoach: jest.fn().mockResolvedValue({}) };
    const provisioner = {
      ensureCoachAuthUser: jest.fn().mockResolvedValue({ created: true, temporaryPassword: 'x', userId: 'uid' }),
    };
    const useCase = new CreateCoachUseCase(repository as never, provisioner as never);

    await useCase.execute('admin', { email: 'a@b.co', firstName: 'Ana', lastName: 'Ruiz' });

    expect(provisioner.ensureCoachAuthUser).toHaveBeenCalledWith('a@b.co', { firstName: 'Ana', lastName: 'Ruiz' });
    expect(repository.createCoach).toHaveBeenCalledWith('admin', {
      email: 'a@b.co',
      firstName: 'Ana',
      lastName: 'Ruiz',
      supabaseUid: 'uid',
    });
  });
});

describe('CoachAuthProvisionerService names', () => {
  it('stores the name in user_metadata for a new user', async () => {
    const writes = mockSupabase([]);

    await new CoachAuthProvisionerService().ensureCoachAuthUser('a@b.co', { firstName: 'Ana', lastName: '' });

    expect(writes[0]?.body.user_metadata).toEqual({ first_name: 'Ana' });
  });

  it('never replaces an existing name with an empty one', async () => {
    const writes = mockSupabase([
      {
        app_metadata: { roles: ['client'] },
        email: 'a@b.co',
        id: 'u1',
        user_metadata: { first_name: 'Old', last_name: 'Keep' },
      },
    ]);

    await new CoachAuthProvisionerService().ensureCoachAuthUser('a@b.co', { firstName: 'New' });

    expect(writes[0]?.body.user_metadata).toEqual({ first_name: 'New', last_name: 'Keep' });
    expect(writes[0]?.body.app_metadata).toEqual({ roles: ['client', 'coach'] });
  });

  it('writes the name of a user who already is a coach', async () => {
    const writes = mockSupabase([{ app_metadata: { roles: ['coach'] }, email: 'a@b.co', id: 'u1' }]);

    await new CoachAuthProvisionerService().ensureCoachAuthUser('a@b.co', { firstName: 'Ana' });

    expect(writes[0]?.body.user_metadata).toEqual({ first_name: 'Ana' });
  });

  it('does not touch an existing coach when no name is sent', async () => {
    const writes = mockSupabase([{ app_metadata: { roles: ['coach'] }, email: 'a@b.co', id: 'u1' }]);

    await new CoachAuthProvisionerService().ensureCoachAuthUser('a@b.co');

    expect(writes).toHaveLength(0);
  });
});

describe('CoachAdminRepositoryPrisma names', () => {
  it('saves and returns the name of a new coach', async () => {
    const prisma = prismaMock(null);
    const repository = new CoachAdminRepositoryPrisma(prisma as never);

    const coach = await repository.createCoach('admin', { email: 'a@b.co', firstName: 'Ana', supabaseUid: 'uid' });

    expect(prisma.user.create).toHaveBeenCalledWith({
      data: { email: 'a@b.co', firstName: 'Ana', supabaseUid: 'uid' },
      select: { id: true },
    });
    expect(coach).toMatchObject({ firstName: 'Ana', lastName: null });
  });

  it('updates only the provided names of an existing user', async () => {
    const prisma = prismaMock({ id: 'user-1' });
    const repository = new CoachAdminRepositoryPrisma(prisma as never);

    await repository.createCoach('admin', { email: 'a@b.co', firstName: 'Ana', lastName: ' ', supabaseUid: 'uid' });

    expect(prisma.user.update).toHaveBeenCalledWith({ where: { id: 'user-1' }, data: { firstName: 'Ana' } });
  });

  it('leaves an existing user untouched when no name is sent', async () => {
    const prisma = prismaMock({ id: 'user-1' });
    const repository = new CoachAdminRepositoryPrisma(prisma as never);

    await repository.createCoach('admin', { email: 'a@b.co', supabaseUid: 'uid' });

    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});

function prismaMock(existingUser: null | { id: string }) {
  return {
    client: { count: jest.fn().mockResolvedValue(0) },
    organizationMember: {
      findFirst: jest.fn().mockResolvedValue({ organizationId: 'org' }),
      upsert: jest.fn().mockResolvedValue({
        archivedAt: null,
        id: 'm1',
        isActive: true,
        user: { email: 'a@b.co', firstName: 'Ana', lastName: null },
        userId: 'user-1',
      }),
    },
    user: {
      create: jest.fn().mockResolvedValue({ id: 'user-1' }),
      findFirst: jest.fn().mockResolvedValue(existingUser),
      update: jest.fn().mockResolvedValue({ id: 'user-1' }),
    },
  };
}

function mockSupabase(users: unknown[]): { body: Record<string, unknown> }[] {
  process.env.SUPABASE_URL = 'https://supabase.example';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role';
  const writes: { body: Record<string, unknown> }[] = [];
  global.fetch = (async (_url: string, init?: RequestInit) => {
    if (init?.method === 'GET') {
      return { json: async () => ({ users }), ok: true } as Response;
    }
    writes.push({ body: JSON.parse(String(init?.body)) });
    return { json: async () => ({ id: 'created' }), ok: true } as Response;
  }) as typeof fetch;
  return writes;
}
