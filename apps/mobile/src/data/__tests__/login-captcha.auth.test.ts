import { clearLoginFailures, LOGIN_FAILURES_BEFORE_CAPTCHA, readLoginFailures } from '@trainerpro/shared';

const signIn = jest.fn();

jest.mock('expo-linking', () => ({
  createURL: (path: string) => `trainerpro://${path}`,
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

jest.mock('../supabase-client', () => ({
  getSupabaseClient: () => ({ auth: { signInWithPassword: signIn } }),
}));

jest.mock('../../store/auth.store', () => ({
  useAuthStore: { getState: () => ({ activeRole: 'client', resetSession: jest.fn() }) },
}));

import { loginWithPassword } from '../auth-service';

const email = 'nobody@example.com';

afterEach(() => {
  clearLoginFailures(email);
  jest.clearAllMocks();
});

describe('loginWithPassword captcha', () => {
  it('asks for a captcha after several failures and then accepts a verified token', async () => {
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
