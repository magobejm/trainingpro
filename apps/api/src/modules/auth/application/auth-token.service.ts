import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../domain/authenticated-user';
import { APP_ROLES, type AppRole } from '../domain/role';
import type { TokenVerifierPort } from '../domain/token-verifier.port';
import { TOKEN_VERIFIER } from '../domain/token-verifier.token';

@Injectable()
export class AuthTokenService {
  constructor(
    @Inject(TOKEN_VERIFIER) private readonly verifier: TokenVerifierPort,
    private readonly prisma: PrismaService,
  ) {}

  async authenticate(token: string): Promise<AuthenticatedUser> {
    const user = await this.verifier.verify(token);
    return { ...user, roles: await this.resolveRoles(user) };
  }

  private async resolveRoles(user: AuthenticatedUser): Promise<AppRole[]> {
    const assigned = new Set<AppRole>(appRoles(user.roles));
    for (const role of await this.membershipRoles(user.subject)) {
      assigned.add(role);
    }
    return [...assigned];
  }

  private async membershipRoles(supabaseUid: string): Promise<AppRole[]> {
    // CI starts the real client with no DATABASE_URL. Skip only that client so a
    // unit test can still pass a fake and read membership roles.
    if (process.env.NODE_ENV === 'test' && !process.env.DATABASE_URL && isPrismaClient(this.prisma)) {
      return [];
    }
    const rows = await this.prisma.organizationMember.findMany({
      where: { archivedAt: null, isActive: true, user: { isActive: true, supabaseUid } },
      select: { role: true },
    });
    return appRoles(rows.map((row) => row.role));
  }
}

function appRoles(roles: readonly string[]): AppRole[] {
  const allowed = new Set<string>(APP_ROLES);
  return roles.map((role) => role.toLowerCase()).filter((role): role is AppRole => allowed.has(role));
}

function isPrismaClient(prisma: PrismaService): boolean {
  return typeof (prisma as { $connect?: unknown }).$connect === 'function';
}
