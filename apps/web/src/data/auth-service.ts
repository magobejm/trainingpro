import {
  clearLoginFailures,
  emailFromAccessToken,
  loginCaptchaRequired,
  mustChangePassword,
  readLoginFailures,
  recordLoginFailure,
  validateNewPassword,
} from '@trainerpro/shared';
import { useAuthStore } from '../store/auth.store';
import { createApiClient } from './api-client';
import { clearAuthPersistenceMode, setAuthPersistenceMode } from './auth-storage';
import { captchaConfigured, verifyLoginCaptcha } from './login-captcha';
import { createSupabaseClient } from './supabase-client';

export type LoginResult = {
  accessToken: string;
};

export type LoginOptions = {
  ephemeral?: boolean;
};

export async function loginWithPassword(
  email: string,
  password: string,
  captchaToken?: string,
  options?: LoginOptions,
): Promise<LoginResult> {
  await assertCaptcha(email, captchaToken);
  setAuthPersistenceMode(options?.ephemeral ? 'session' : 'local');
  const supabase = createSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.session?.access_token) {
    recordLoginFailure(email);
    throw new Error(error?.message ?? 'Missing access token');
  }
  clearLoginFailures(email);
  return { accessToken: data.session.access_token };
}

async function assertCaptcha(email: string, captchaToken?: string): Promise<void> {
  if (!captchaConfigured() || !loginCaptchaRequired(readLoginFailures(email))) return;
  if (!captchaToken) throw new Error('captcha_required');
  await verifyLoginCaptcha(captchaToken);
}

export type PasswordRecoveryInput = {
  accessToken: string;
  password: string;
  refreshToken: string;
};

export async function requestPasswordReset(email: string, captchaToken?: string): Promise<void> {
  if (captchaConfigured()) {
    if (!captchaToken) throw new Error('captcha_required');
    await verifyLoginCaptcha(captchaToken);
  }
  const supabase = createSupabaseClient();
  const redirectTo = (globalThis as { location?: { origin?: string } }).location?.origin;
  const { error } = await supabase.auth.resetPasswordForEmail(email, redirectTo ? { redirectTo } : undefined);
  if (error) {
    throw new Error(error.message);
  }
}

/** Abre la sesión temporal del enlace, fija la contraseña nueva y cierra esa sesión. */
export async function completePasswordRecovery(input: PasswordRecoveryInput): Promise<void> {
  setAuthPersistenceMode('session');
  const supabase = createSupabaseClient();
  const opened = await supabase.auth.setSession({ access_token: input.accessToken, refresh_token: input.refreshToken });
  if (opened.error) {
    throw new Error(opened.error.message);
  }
  const email = emailFromAccessToken(input.accessToken) ?? undefined;
  assertAcceptablePassword(input.password, email);
  await savePasswordOnServer(input.accessToken, input.password);
  await supabase.auth.signOut({ scope: 'global' });
  clearAuthPersistenceMode();
}

export type PasswordChangeInput = {
  currentPassword: string;
  password: string;
};

/** Comprueba la contraseña actual y guarda la nueva sin cerrar la sesión. */
export async function changeCurrentPassword(input: PasswordChangeInput): Promise<void> {
  const supabase = createSupabaseClient();
  const current = await supabase.auth.getUser();
  const email = current.data.user?.email;
  if (current.error || !email) {
    throw new Error(current.error?.message ?? 'Missing authenticated user');
  }
  assertAcceptablePassword(input.password, email);
  const signed = await supabase.auth.signInWithPassword({ email, password: input.currentPassword });
  if (signed.error) {
    throw new Error(signed.error.message);
  }
  const accessToken = signed.data.session?.access_token;
  if (!accessToken) {
    throw new Error('Missing access token');
  }
  await savePasswordOnServer(accessToken, input.password);
  if (await adoptRefreshedSession(supabase)) {
    await revokeOtherSessions(supabase);
  }
}

async function adoptRefreshedSession(supabase: ReturnType<typeof createSupabaseClient>): Promise<boolean> {
  const refreshed = await supabase.auth.refreshSession();
  const next = refreshed.data.session?.access_token;
  if (next && !mustChangePassword(next)) {
    useAuthStore.getState().refreshToken(next);
    return true;
  }
  await supabase.auth.signOut();
  useAuthStore.getState().clearSession();
  return false;
}

async function revokeOtherSessions(supabase: ReturnType<typeof createSupabaseClient>): Promise<void> {
  const revoked = await supabase.auth.signOut({ scope: 'others' });
  if (revoked.error) throw new Error('session_revoke_failed');
}

export async function readSignedInEmail(): Promise<string | null> {
  const current = await createSupabaseClient().auth.getUser();
  return current.data.user?.email ?? null;
}

function assertAcceptablePassword(password: string, email?: string): void {
  const issue = validateNewPassword(password, password, { email });
  if (issue) {
    throw new Error(issue);
  }
}

async function savePasswordOnServer(accessToken: string, password: string): Promise<void> {
  const activeRole = useAuthStore.getState().activeRole ?? 'client';
  await createApiClient({ accessToken, activeRole, suppressUnauthorizedEvent: true }).post('/auth/password', {
    password,
  });
}

export async function logoutSession(): Promise<void> {
  const supabase = createSupabaseClient();
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message);
    }
  } finally {
    clearAuthPersistenceMode();
  }
}
