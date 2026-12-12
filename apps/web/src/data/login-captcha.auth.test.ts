import { clearLoginFailures, LOGIN_FAILURES_BEFORE_CAPTCHA, readLoginFailures } from '@trainerpro/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';

const signIn = vi.hoisted(() => vi.fn());

vi.mock('./supabase-client', () => ({
  createSupabaseClient: () => ({ auth: { signInWithPassword: signIn } }),
}));

const { loginWithPassword } = await import('./auth-service');

const email = 'nobody@example.com';

afterEach(() => {
  clearLoginFailures(email);
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('loginWithPassword captcha', () => {
  it('asks for a captcha after several failures and then accepts a verified token', async () => {
    signIn.mockResolvedValue({ error: { message: 'Invalid login credentials' } });
    for (let attempt = 0; attempt < LOGIN_FAILURES_BEFORE_CAPTCHA; attempt += 1) {
      await expect(loginWithPassword(email, 'wrong')).rejects.toThrow('Invalid login credentials');
    }
    await expect(loginWithPassword(email, 'wrong')).rejects.toThrow('captcha_required');
    expect(signIn).toHaveBeenCalledTimes(LOGIN_FAILURES_BEFORE_CAPTCHA);

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    signIn.mockResolvedValue({ data: { session: { access_token: 'token' } }, error: null });
    await expect(loginWithPassword(email, 'right', 'turnstile-token')).resolves.toEqual({ accessToken: 'token' });
    expect(readLoginFailures(email)).toBe(0);
  });
});
