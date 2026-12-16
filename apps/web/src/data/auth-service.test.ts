import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const auth = {
  getUser: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  setSession: vi.fn(),
  refreshSession: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  updateUser: vi.fn(),
};
const post = vi.hoisted(() => vi.fn());

vi.mock('./supabase-client', () => ({ createSupabaseClient: () => ({ auth }) }));
vi.mock('./login-captcha', () => ({
  captchaConfigured: () => false,
  verifyLoginCaptcha: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('./api-client', () => ({ createApiClient: () => ({ post }) }));
vi.mock('../store/auth.store', () => ({
  useAuthStore: { getState: () => ({ activeRole: 'coach', clearSession: vi.fn(), refreshToken: vi.fn() }) },
}));

const { getAuthPersistenceMode, resetAuthStorageForTests } = await import('./auth-storage');
const { changeCurrentPassword, completePasswordRecovery, logoutSession, requestPasswordReset } =
  await import('./auth-service');

const INPUT = { accessToken: 'access', password: 'new-password-1', refreshToken: 'refresh' };
const SIGNED_IN = { data: { session: { access_token: 'session-token' } }, error: null };

beforeEach(() => {
  auth.resetPasswordForEmail.mockResolvedValue({ error: null });
  auth.setSession.mockResolvedValue({ error: null });
  auth.signInWithPassword.mockResolvedValue(SIGNED_IN);
  auth.updateUser.mockResolvedValue({ error: null });
  auth.refreshSession.mockResolvedValue({ data: { session: { access_token: 'refreshed' } }, error: null });
  auth.signOut.mockResolvedValue({ error: null });
  post.mockResolvedValue(undefined);
});

afterEach(() => {
  resetAuthStorageForTests();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('requestPasswordReset', () => {
  it('asks Supabase to send the email and come back to this app', async () => {
    vi.stubGlobal('location', { origin: 'https://app.example.com' });
    await requestPasswordReset('coach@example.com', 'captcha-token');
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('coach@example.com', {
      redirectTo: 'https://app.example.com',
    });
  });

  it('does not set a redirect when there is no browser location', async () => {
    await requestPasswordReset('coach@example.com', 'captcha-token');
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('coach@example.com', undefined);
  });

  it('surfaces the Supabase error', async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ error: { message: 'rate limit' } });
    await expect(requestPasswordReset('coach@example.com', 'captcha-token')).rejects.toThrow('rate limit');
  });
});

describe('completePasswordRecovery', () => {
  it('opens the link session, sets the password and then closes that session', async () => {
    await completePasswordRecovery(INPUT);
    expect(auth.setSession).toHaveBeenCalledWith({ access_token: 'access', refresh_token: 'refresh' });
    expect(post).toHaveBeenCalledWith('/auth/password', { password: 'new-password-1' });
    expect(auth.updateUser).not.toHaveBeenCalled();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'global' });
    expect(auth.setSession.mock.invocationCallOrder[0]).toBeLessThan(post.mock.invocationCallOrder[0] ?? 0);
    expect(post.mock.invocationCallOrder[0]).toBeLessThan(auth.signOut.mock.invocationCallOrder[0] ?? 0);
    expect(getAuthPersistenceMode()).toBe('local');
  });

  it('keeps recovery in session mode before opening the link session', async () => {
    auth.setSession.mockImplementation(async () => {
      expect(getAuthPersistenceMode()).toBe('session');
      return { error: null };
    });
    await completePasswordRecovery(INPUT);
  });

  it('stops when the link session cannot be opened', async () => {
    auth.setSession.mockResolvedValue({ error: { message: 'Invalid Refresh Token' } });
    await expect(completePasswordRecovery(INPUT)).rejects.toThrow('Invalid Refresh Token');
    expect(post).not.toHaveBeenCalled();
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('keeps the session open when the password is rejected so the user can retry', async () => {
    post.mockRejectedValue(new Error('tooCommon'));
    await expect(completePasswordRecovery(INPUT)).rejects.toThrow('tooCommon');
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});

describe('changeCurrentPassword', () => {
  const input = { currentPassword: 'current-password', password: 'new-password-1' };

  beforeEach(() => {
    auth.getUser.mockResolvedValue({ data: { user: { email: 'coach@example.com' } }, error: null });
    auth.signInWithPassword.mockResolvedValue(SIGNED_IN);
  });

  it('rejects the current password without changing it or signing out', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials' } });
    await expect(changeCurrentPassword(input)).rejects.toThrow('Invalid login credentials');
    expect(post).not.toHaveBeenCalled();
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('saves the new password and keeps the session open', async () => {
    await changeCurrentPassword(input);
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'coach@example.com',
      password: 'current-password',
    });
    expect(post).toHaveBeenCalledWith('/auth/password', { password: 'new-password-1' });
    expect(auth.updateUser).not.toHaveBeenCalled();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'others' });
  });
});

describe('logoutSession', () => {
  it('clears persistence mode even when signOut rejects', async () => {
    auth.signOut.mockResolvedValue({ error: { message: 'network error' } });
    await expect(logoutSession()).rejects.toThrow('network error');
    expect(getAuthPersistenceMode()).toBe('local');
  });
});
