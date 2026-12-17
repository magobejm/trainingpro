import { clearLoginFailures, LOGIN_FAILURES_BEFORE_CAPTCHA, readLoginFailures } from '@trainerpro/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';

const signIn = vi.hoisted(() => vi.fn());
const resetPasswordForEmail = vi.hoisted(() => vi.fn().mockResolvedValue({ error: null }));

vi.mock('./supabase-client', () => ({
  createSupabaseClient: () => ({ auth: { resetPasswordForEmail, signInWithPassword: signIn } }),
}));

const { getAuthPersistenceMode, resetAuthStorageForTests } = await import('./auth-storage');
const { loginWithPassword, requestPasswordReset } = await import('./auth-service');

const email = 'nobody@example.com';

afterEach(() => {
  delete process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;
  clearLoginFailures(email);
  resetAuthStorageForTests();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('loginWithPassword captcha', () => {
  it('keeps trying the password when Turnstile is not configured', async () => {
    delete process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;
    signIn.mockResolvedValue({ error: { message: 'Invalid login credentials' } });
    for (let attempt = 0; attempt < LOGIN_FAILURES_BEFORE_CAPTCHA + 1; attempt += 1) {
      await expect(loginWithPassword(email, 'wrong')).rejects.toThrow('Invalid login credentials');
    }
    expect(signIn).toHaveBeenCalledTimes(LOGIN_FAILURES_BEFORE_CAPTCHA + 1);
  });

  it('asks for a captcha after several failures and then accepts a verified token', async () => {
    process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY = 'site-key';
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
    expect(getAuthPersistenceMode()).toBe('local');
  });

  it('switches storage to session mode when ephemeral login is requested', async () => {
    signIn.mockResolvedValue({ data: { session: { access_token: 'ephemeral-jwt' } }, error: null });
    await expect(loginWithPassword(email, 'right', undefined, { ephemeral: true })).resolves.toEqual({
      accessToken: 'ephemeral-jwt',
    });
    expect(getAuthPersistenceMode()).toBe('session');
  });
});

describe('requestPasswordReset captcha', () => {
  it('sends the email without a captcha when Turnstile is not configured', async () => {
    delete process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;
    await requestPasswordReset(email);
    expect(resetPasswordForEmail).toHaveBeenCalledWith(email, undefined);
  });

  it('requires a captcha before the email when Turnstile is configured', async () => {
    process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY = 'site-key';
    await expect(requestPasswordReset(email)).rejects.toThrow('captcha_required');
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
  });
});
