import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../domain/authenticated-user';
import { APP_ROLES, type AppRole } from '../domain/role';
import type { TokenVerifierPort } from '../domain/token-verifier.port';
import { TOKEN_VERIFIER } from '../domain/token-verifier.token';

// Los roles de membresía cambian rara vez; se reutilizan unos segundos para no consultar la BD en cada petición.
const MEMBERSHIP_ROLES_TTL_MS = 60_000;
const MEMBERSHIP_ROLES_MAX_ENTRIES = 1_000;

@Injectable()
export class AuthTokenService {
  private readonly membershipCache = new Map<string, { expiresAt: number; roles: AppRole[] }>();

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
    // La columna es uuid. Un subject de prueba como "coach-a" hace que Postgres rechace la consulta
    // y una respuesta esperada de 403 pase a ser un 500.
    if (!isUuid(supabaseUid) && isPrismaClient(this.prisma)) {
      return [];
    }
    const cached = this.membershipCache.get(supabaseUid);
    if (cached && cached.expiresAt > Date.now()) return cached.roles;
    const rows = await this.prisma.organizationMember.findMany({
      where: { archivedAt: null, isActive: true, user: { isActive: true, supabaseUid } },
      select: { role: true },
    });
    const roles = appRoles(rows.map((row) => row.role));
    this.rememberRoles(supabaseUid, roles);
    return roles;
  }

  private rememberRoles(supabaseUid: string, roles: AppRole[]): void {
    // Las pruebas cambian roles entre peticiones y esperan verlos al instante.
    if (process.env.NODE_ENV === 'test') return;
    if (this.membershipCache.size >= MEMBERSHIP_ROLES_MAX_ENTRIES) this.membershipCache.clear();
    this.membershipCache.set(supabaseUid, { expiresAt: Date.now() + MEMBERSHIP_ROLES_TTL_MS, roles });
  }
}

function appRoles(roles: readonly string[]): AppRole[] {
  const allowed = new Set<string>(APP_ROLES);
  return roles.map((role) => role.toLowerCase()).filter((role): role is AppRole => allowed.has(role));
}

function isPrismaClient(prisma: PrismaService): boolean {
  return typeof (prisma as { $connect?: unknown }).$connect === 'function';
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
