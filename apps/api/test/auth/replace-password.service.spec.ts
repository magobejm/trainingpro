import { BadRequestException } from '@nestjs/common';
import { ReplacePasswordService } from '../../src/modules/auth/application/replace-password.service';

describe('ReplacePasswordService', () => {
  const user = { email: 'ana@example.com', roles: ['coach'], subject: 'user-1' };

  it('rejects a password that breaks the policy before calling Supabase', async () => {
    const service = new ReplacePasswordService();
    await expect(service.replace(user, { password: 'password1234' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a password that contains the account email', async () => {
    const service = new ReplacePasswordService();
    await expect(service.replace(user, { password: 'ana-secret-123' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('stores an acceptable password through the admin API', async () => {
    process.env.SUPABASE_URL = 'http://supabase.test';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-test';
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        json: async () => ({ app_metadata: { must_change_password: true, roles: ['coach'] } }),
        ok: true,
      })
      .mockResolvedValueOnce({ json: async () => ({}), ok: true });
    const previous = global.fetch;
    global.fetch = fetchMock as unknown as typeof fetch;
    try {
      const service = new ReplacePasswordService();
      await expect(service.replace(user, { password: 'Correct-horse-1' })).resolves.toEqual({ updated: true });
      const [getUrl, getInit] = fetchMock.mock.calls[0] as [string, RequestInit];
      const [putUrl, putInit] = fetchMock.mock.calls[1] as [string, RequestInit];
      expect(getUrl).toBe('http://supabase.test/auth/v1/admin/users/user-1');
      expect(getInit.method).toBe('GET');
      expect(putUrl).toBe('http://supabase.test/auth/v1/admin/users/user-1');
      expect(JSON.parse(String(putInit.body))).toEqual({
        app_metadata: { must_change_password: false, roles: ['coach'] },
        password: 'Correct-horse-1',
      });
    } finally {
      global.fetch = previous;
    }
  });
});
