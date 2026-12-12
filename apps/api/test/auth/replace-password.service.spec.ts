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
    const fetchMock = jest.fn().mockResolvedValue({ ok: true });
    const previous = global.fetch;
    global.fetch = fetchMock as unknown as typeof fetch;
    try {
      const service = new ReplacePasswordService();
      await expect(service.replace(user, { password: 'Correct-horse-1' })).resolves.toEqual({ updated: true });
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('http://supabase.test/auth/v1/admin/users/user-1');
      expect(JSON.parse(String(init.body))).toEqual({ password: 'Correct-horse-1' });
    } finally {
      global.fetch = previous;
    }
  });
});
