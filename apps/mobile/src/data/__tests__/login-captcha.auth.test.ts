import { clearLoginFailures, LOGIN_FAILURES_BEFORE_CAPTCHA, readLoginFailures } from '@trainerpro/shared';

const signIn = jest.fn();
const resetPasswordForEmail = jest.fn().mockResolvedValue({ error: null });

jest.mock('expo-linking', () => ({
  createURL: (path: string) => `trainerpro://${path}`,
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

jest.mock('../supabase-client', () => ({
  getSupabaseClient: () => ({ auth: { resetPasswordForEmail, signInWithPassword: signIn } }),
}));

jest.mock('../../store/auth.store', () => ({
  useAuthStore: { getState: () => ({ activeRole: 'client', resetSession: jest.fn() }) },
}));

import { loginWithPassword, requestPasswordReset } from '../auth-service';

const email = 'nobody@example.com';

afterEach(() => {
  delete process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;
  clearLoginFailures(email);
  jest.clearAllMocks();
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

    global.fetch = jest.fn().mockResolvedValue({ ok: true }) as typeof fetch;
    signIn.mockResolvedValue({ data: { session: { access_token: 'token' } }, error: null });
    await loginWithPassword(email, 'right', 'turnstile-token');
    expect(readLoginFailures(email)).toBe(0);
  });
});

describe('requestPasswordReset captcha', () => {
  it('sends the email without a captcha when Turnstile is not configured', async () => {
    delete process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;
    await requestPasswordReset(email);
    expect(resetPasswordForEmail).toHaveBeenCalled();
  });

  it('requires a captcha before the email when Turnstile is configured', async () => {
    process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY = 'site-key';
    await expect(requestPasswordReset(email)).rejects.toThrow('captcha_required');
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
  });
});
