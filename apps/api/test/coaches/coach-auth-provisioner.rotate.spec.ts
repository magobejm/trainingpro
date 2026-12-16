import { InternalServerErrorException } from '@nestjs/common';
import { CoachAuthProvisionerService } from '../../src/modules/coaches/application/services/coach-auth-provisioner.service';

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
});

it('replaces the existing password and requires a change on the next login', async () => {
  const calls = mockSupabase(async (url, init) => {
    if (url.includes('/auth/v1/admin/users?')) {
      return json({
        users: [{ app_metadata: { extra: true, roles: ['coach'] }, email: 'coach@example.com', id: 'user-1' }],
      });
    }
    if (init?.method === 'GET') {
      return json({ app_metadata: { extra: true, roles: ['coach'] }, id: 'user-1' });
    }
    return json({ id: 'user-1' });
  });

  const result = await new CoachAuthProvisionerService().rotateCoachAuthPassword('  Coach@Example.com ');
  const update = calls.find((call) => call.init?.method === 'PUT');
  const body = JSON.parse(String(update?.init?.body));

  expect(body.password).toBe(result.temporaryPassword);
  expect(body.app_metadata).toEqual({ extra: true, must_change_password: true, roles: ['coach'] });
  expect(result).toEqual({ temporaryPassword: result.temporaryPassword, userId: 'user-1' });
  expect(calls.some((call) => call.init?.method === 'POST')).toBe(false);
});

it('creates the auth user with a temporary password when the coach has none', async () => {
  const calls = mockSupabase(async (url, init) => {
    if (url.includes('/auth/v1/admin/users?')) {
      return json({ users: [] });
    }
    if (init?.method === 'POST') {
      return json({ id: 'created-1' });
    }
    return json({});
  });

  const result = await new CoachAuthProvisionerService().rotateCoachAuthPassword('new@example.com');
  const created = calls.find((call) => call.init?.method === 'POST');
  const body = JSON.parse(String(created?.init?.body));

  expect(body.password).toBe(result.temporaryPassword);
  expect(body.app_metadata.must_change_password).toBe(true);
  expect(body.app_metadata.roles).toEqual(['coach']);
  expect(result.userId).toBe('created-1');
});

it('does not return a password when the auth update fails', async () => {
  mockSupabase(async (url, init) => {
    if (url.includes('/auth/v1/admin/users?')) {
      return json({ users: [{ app_metadata: { roles: ['coach'] }, email: 'coach@example.com', id: 'user-1' }] });
    }
    if (init?.method === 'GET') {
      return json({ app_metadata: { roles: ['coach'] }, id: 'user-1' });
    }
    return json({}, false);
  });

  await expect(new CoachAuthProvisionerService().rotateCoachAuthPassword('coach@example.com')).rejects.toBeInstanceOf(
    InternalServerErrorException,
  );
});

function mockSupabase(
  handler: (url: string, init?: RequestInit) => Promise<Response>,
): { init?: RequestInit; url: string }[] {
  process.env.SUPABASE_URL = 'https://supabase.example';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role';
  const calls: { init?: RequestInit; url: string }[] = [];
  global.fetch = (async (url: string, init?: RequestInit) => {
    calls.push({ init, url: String(url) });
    return handler(String(url), init);
  }) as typeof fetch;
  return calls;
}

function json(body: unknown, ok = true): Response {
  return { json: async () => body, ok } as Response;
}
