import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const url = process.env.TEST_SESSION_DATABASE_URL;
const postgres = url ? describe : describe.skip;
jest.setTimeout(30000);

postgres('public schema RLS and search_path hardening (#181)', () => {
  let db: PrismaClient;

  beforeAll(() => {
    const local = new URL(url!);
    if (!['localhost', '127.0.0.1', '[::1]'].includes(local.hostname)) {
      throw new Error('Requires a local test database');
    }
    db = new PrismaClient({ datasources: { db: { url: local.toString() } } });
  });

  afterAll(async () => {
    await db?.$disconnect();
  });

  it('enables RLS on every table in public', async () => {
    const counts = await db.$queryRaw<Array<{ total: number }>>`
      SELECT count(*)::int AS total FROM pg_tables WHERE schemaname = 'public'
    `;
    expect(counts[0]?.total).toBeGreaterThan(50);

    const unprotected = await db.$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public' AND rowsecurity = false
      ORDER BY tablename
    `;
    expect(unprotected).toEqual([]);
  });

  it('pins search_path on public.normalize_search and keeps search behavior working', async () => {
    const meta = await db.$queryRaw<Array<{ proconfig: string[] | null; public_exec: boolean }>>`
      SELECT
        p.proconfig,
        has_function_privilege('public', p.oid, 'EXECUTE') AS public_exec
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.proname = 'normalize_search'
    `;
    expect(meta).toHaveLength(1);
    expect(meta[0]?.proconfig).toContain('search_path=pg_catalog');
    expect(meta[0]?.public_exec).toBe(false);

    const normalized = await db.$queryRaw<Array<{ value: string }>>`
      SELECT public.normalize_search('Árbol & Café 123') AS value
    `;
    expect(normalized[0]?.value).toBe('arbolcafe123');
  });

  it('strips anon/authenticated grants when present and blocks row reads for non-bypass roles', async () => {
    const apiRoles = await db.$queryRaw<Array<{ rolname: string }>>`
      SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') ORDER BY rolname
    `;
    for (const { rolname } of apiRoles) {
      const readable = await db.$queryRawUnsafe<Array<{ relname: string }>>(
        `SELECT c.relname
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public'
           AND c.relkind IN ('r', 'p')
           AND has_table_privilege($1, c.oid, 'SELECT')`,
        rolname,
      );
      expect(readable).toEqual([]);
      const fnExec = await db.$queryRawUnsafe<Array<{ allowed: boolean }>>(
        `SELECT has_function_privilege($1, p.oid, 'EXECUTE') AS allowed
         FROM pg_proc p
         JOIN pg_namespace n ON n.oid = p.pronamespace
         WHERE n.nspname = 'public' AND p.proname = 'normalize_search'`,
        rolname,
      );
      expect(fnExec[0]?.allowed).toBe(false);
    }

    await verifyNonBypassRoleSeesZeroRows(db);
  });
});

async function verifyNonBypassRoleSeesZeroRows(db: PrismaClient): Promise<void> {
  const orgId = randomUUID();
  await db.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rls_probe_reader') THEN
          CREATE ROLE rls_probe_reader NOLOGIN NOBYPASSRLS;
        END IF;
        EXECUTE format('GRANT rls_probe_reader TO %I', current_user);
      END
      $$;
    `);
    await tx.organization.create({ data: { id: orgId, name: 'rls-probe' } });
    await tx.$executeRawUnsafe('GRANT USAGE ON SCHEMA public TO rls_probe_reader');
    await tx.$executeRawUnsafe('GRANT SELECT ON public.organization TO rls_probe_reader');

    const asOwner = await tx.$queryRawUnsafe<Array<{ cnt: number }>>(
      'SELECT count(*)::int AS cnt FROM public.organization WHERE id = $1::uuid',
      orgId,
    );
    expect(asOwner[0]?.cnt).toBe(1);

    await tx.$executeRawUnsafe('SET LOCAL ROLE rls_probe_reader');
    const asNonBypass = await tx.$queryRawUnsafe<Array<{ cnt: number }>>(
      'SELECT count(*)::int AS cnt FROM public.organization WHERE id = $1::uuid',
      orgId,
    );
    expect(asNonBypass[0]?.cnt).toBe(0);

    await tx.$executeRawUnsafe('RESET ROLE');
    await tx.$executeRawUnsafe('DELETE FROM public.organization WHERE id = $1::uuid', orgId);
    await tx.$executeRawUnsafe('REVOKE ALL ON public.organization FROM rls_probe_reader');
    await tx.$executeRawUnsafe('REVOKE USAGE ON SCHEMA public FROM rls_probe_reader');
    await tx.$executeRawUnsafe('DROP ROLE IF EXISTS rls_probe_reader');
  });
}
