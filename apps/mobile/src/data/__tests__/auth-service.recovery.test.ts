const mockAuth = {
  getUser: jest.fn(),
  refreshSession: jest.fn(),
  resetPasswordForEmail: jest.fn(),
  setSession: jest.fn(),
  signInWithPassword: jest.fn(),
  signOut: jest.fn(),
  updateUser: jest.fn(),
};

jest.mock('expo-linking', () => ({
  createURL: (path: string) => `trainerpro://${path}`,
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

jest.mock('../supabase-client', () => ({
  getSupabaseClient: () => ({ auth: mockAuth }),
}));

jest.mock('../login-captcha', () => ({
  captchaConfigured: () => false,
  verifyLoginCaptcha: jest.fn().mockResolvedValue(undefined),
}));

const mockPost = jest.fn();

jest.mock('../api-client', () => ({
  createApiClient: () => ({ post: mockPost }),
}));

jest.mock('../../store/auth.store', () => ({
  useAuthStore: {
    getState: () => ({ activeRole: 'client', applySession: jest.fn(), resetSession: jest.fn(), userId: 'user-1' }),
  },
}));

import { changeCurrentPassword, completePasswordRecovery, requestPasswordReset } from '../auth-service';

const INPUT = { accessToken: 'access', password: 'long-enough-1', refreshToken: 'refresh' };
const SIGNED_IN = { data: { session: { access_token: 'session-token' } }, error: null };

describe('password recovery auth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuth.resetPasswordForEmail.mockResolvedValue({ error: null });
    mockAuth.setSession.mockResolvedValue({ error: null });
    mockAuth.updateUser.mockResolvedValue({ error: null });
    mockAuth.signOut.mockResolvedValue({ error: null });
    mockPost.mockResolvedValue(undefined);
  });

  it('asks Supabase to email the native reset link', async () => {
    await requestPasswordReset('coach@example.com', 'captcha-token');

    expect(mockAuth.resetPasswordForEmail).toHaveBeenCalledWith('coach@example.com', {
      redirectTo: 'trainerpro://reset-password',
    });
  });

  it('sets the temporary session, saves the password and signs that session out', async () => {
    await completePasswordRecovery(INPUT);

    expect(mockAuth.setSession).toHaveBeenCalledWith({ access_token: 'access', refresh_token: 'refresh' });
    expect(mockPost).toHaveBeenCalledWith('/auth/password', { password: 'long-enough-1' });
    expect(mockAuth.updateUser).not.toHaveBeenCalled();
    expect(mockAuth.signOut).toHaveBeenCalledWith({ scope: 'global' });
  });

  it('stops when the recovery session cannot be opened', async () => {
    mockAuth.setSession.mockResolvedValue({ error: { message: 'Invalid Refresh Token' } });

    await expect(completePasswordRecovery(INPUT)).rejects.toThrow('Invalid Refresh Token');
    expect(mockPost).not.toHaveBeenCalled();
  });
});

describe('changeCurrentPassword', () => {
  const input = { currentPassword: 'current-password', password: 'long-enough-1' };

  beforeEach(() => {
    mockAuth.getUser.mockResolvedValue({ data: { user: { email: 'coach@example.com' } }, error: null });
    mockAuth.refreshSession.mockResolvedValue({ data: { session: { access_token: 'refreshed' } }, error: null });
    mockAuth.signInWithPassword.mockResolvedValue(SIGNED_IN);
    mockAuth.updateUser.mockResolvedValue({ error: null });
    mockPost.mockResolvedValue(undefined);
  });

  it('rejects the current password without changing it or signing out', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials' } });
    await expect(changeCurrentPassword(input)).rejects.toThrow('Invalid login credentials');
    expect(mockPost).not.toHaveBeenCalled();
    expect(mockAuth.signOut).not.toHaveBeenCalled();
  });

  it('saves the new password and keeps the session open', async () => {
    await changeCurrentPassword(input);
    expect(mockAuth.signInWithPassword).toHaveBeenCalledWith({
      email: 'coach@example.com',
      password: 'current-password',
    });
    expect(mockPost).toHaveBeenCalledWith('/auth/password', { password: 'long-enough-1' });
    expect(mockAuth.updateUser).not.toHaveBeenCalled();
    expect(mockAuth.signOut).toHaveBeenCalledWith({ scope: 'others' });
  });
});
