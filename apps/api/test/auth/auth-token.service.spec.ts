import { AuthTokenService } from '../../src/modules/auth/application/auth-token.service';
import type { TokenVerifierPort } from '../../src/modules/auth/domain/token-verifier.port';
import type { PrismaService } from '../../src/common/prisma/prisma.service';

describe('AuthTokenService', () => {
  it('uses organization membership when the token only has the Supabase role', async () => {
    const verifier: TokenVerifierPort = {
      verify: async () => ({ email: 'coach@example.com', roles: ['authenticated'], subject: 'uid-1' }),
    };
    const prisma = {
      organizationMember: {
        findMany: async () => [{ role: 'COACH' }, { role: 'ADMIN' }],
      },
    } as unknown as PrismaService;
    const service = new AuthTokenService(verifier, prisma);

    await expect(service.authenticate('token')).resolves.toEqual({
      email: 'coach@example.com',
      roles: ['coach', 'admin'],
      subject: 'uid-1',
    });
  });

  it('keeps app roles from the token and ignores user-editable claims already dropped by the verifier', async () => {
    const verifier: TokenVerifierPort = {
      verify: async () => ({ email: 'coach@example.com', roles: ['coach'], subject: 'uid-2' }),
    };
    const prisma = {
      organizationMember: { findMany: async () => [] },
    } as unknown as PrismaService;
    const service = new AuthTokenService(verifier, prisma);

    await expect(service.authenticate('token')).resolves.toMatchObject({ roles: ['coach'] });
  });

  it('does not query membership when the real client receives a non-uuid subject', async () => {
    const findMany = jest.fn();
    const verifier: TokenVerifierPort = {
      verify: async () => ({ email: 'coach@example.com', roles: ['coach'], subject: 'coach-a' }),
    };
    const prisma = {
      $connect: async () => undefined,
      organizationMember: { findMany },
    } as unknown as PrismaService;
    const service = new AuthTokenService(verifier, prisma);

    await expect(service.authenticate('token')).resolves.toMatchObject({ roles: ['coach'], subject: 'coach-a' });
    expect(findMany).not.toHaveBeenCalled();
  });
});
