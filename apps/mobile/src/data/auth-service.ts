import {
  clearLoginFailures,
  emailFromAccessToken,
  loginCaptchaRequired,
  mustChangePassword,
  readLoginFailures,
  recordLoginFailure,
  validateNewPassword,
} from '@trainerpro/shared';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import { useAuthStore } from '../store/auth.store';
import { createApiClient } from './api-client';
import { captchaConfigured, verifyLoginCaptcha } from './login-captcha';
import { resolvePasswordResetRedirect } from './password-reset-redirect';
import { beginStartupTrace, markStartupStep } from './startup-metrics';
import { getSupabaseClient } from './supabase-client';

export type PasswordRecoveryInput = {
  accessToken: string;
  password: string;
  refreshToken: string;
};

let refreshedAccessToken: string | null = null;
let refreshTask: Promise<boolean> | null = null;

export async function loginWithPassword(email: string, password: string, captchaToken?: string): Promise<void> {
  await assertCaptcha(email, captchaToken);
  beginStartupTrace('fresh_login');
  const startedAt = Date.now();
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({ email, password });
  if (error || !data.session?.access_token) {
    recordLoginFailure(email);
    throw new Error(error?.message ?? 'Missing access token');
  }
  markStartupStep('supabase_token', { durationMs: Math.max(0, Date.now() - startedAt) });
  clearLoginFailures(email);
}

async function assertCaptcha(email: string, captchaToken?: string): Promise<void> {
  if (!captchaConfigured() || !loginCaptchaRequired(readLoginFailures(email))) return;
  if (!captchaToken) throw new Error('captcha_required');
  await verifyLoginCaptcha(captchaToken);
}

export async function requestPasswordReset(email: string, captchaToken?: string): Promise<void> {
  if (captchaConfigured()) {
    if (!captchaToken) throw new Error('captcha_required');
    await verifyLoginCaptcha(captchaToken);
  }
  const redirectTo = resolvePasswordResetRedirect(Platform.OS, (path) => Linking.createURL(path));
  const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email, { redirectTo });
  if (error) {
    throw new Error(error.message);
  }
}

/** Abre la sesión temporal del enlace, fija la contraseña nueva y cierra esa sesión. */
export async function completePasswordRecovery(input: PasswordRecoveryInput): Promise<void> {
  const supabase = getSupabaseClient();
  const opened = await supabase.auth.setSession({
    access_token: input.accessToken,
    refresh_token: input.refreshToken,
  });
  if (opened.error) {
    throw new Error(opened.error.message);
  }
  const email = emailFromAccessToken(input.accessToken) ?? undefined;
  assertAcceptablePassword(input.password, email);
  await savePasswordOnServer(input.accessToken, input.password);
  await supabase.auth.signOut({ scope: 'global' });
}

export type PasswordChangeInput = {
  currentPassword: string;
  password: string;
};

/** Comprueba la contraseña actual y guarda la nueva sin cerrar la sesión. */
export async function changeCurrentPassword(input: PasswordChangeInput): Promise<void> {
  const supabase = getSupabaseClient();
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

async function adoptRefreshedSession(supabase: ReturnType<typeof getSupabaseClient>): Promise<boolean> {
  const refreshed = await supabase.auth.refreshSession();
  const next = refreshed.data.session?.access_token;
  const state = useAuthStore.getState();
  if (next && state.userId && !mustChangePassword(next)) {
    state.applySession(next, state.userId);
    return true;
  }
  await supabase.auth.signOut();
  state.resetSession();
  return false;
}

async function revokeOtherSessions(supabase: ReturnType<typeof getSupabaseClient>): Promise<void> {
  const revoked = await supabase.auth.signOut({ scope: 'others' });
  if (revoked.error) throw new Error('session_revoke_failed');
}

export async function readSignedInEmail(): Promise<string | null> {
  const current = await getSupabaseClient().auth.getUser();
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
  await createApiClient({ accessToken, activeRole, skipUnauthorizedHandler: true }).post('/auth/password', {
    password,
  });
}

export async function logout(): Promise<void> {
  await unregisterCurrentPushToken().catch(() => undefined);
  refreshedAccessToken = null;
  const failed = await getSupabaseClient()
    .auth.signOut({ scope: 'local' })
    .then(({ error }) => Boolean(error))
    .catch(() => true);
  if (failed) {
    onLogoutCleanup?.();
    useAuthStore.getState().resetSession();
  }
}

let onLogoutCleanup: (() => void) | null = null;

/** La limpieza de datos del usuario que debe ocurrir aunque signOut falle. */
export function setLogoutCleanup(cleanup: (() => void) | null): void {
  onLogoutCleanup = cleanup;
}

/**
 * Responde a un 401. 
equestToken es el token con el que se hizo la llamada: si ya no es el actual,
 * otra llamada ya renovó la sesión y no hay nada que hacer. Devuelve true si se renovó el token.
 */
export async function handleUnauthorized(requestToken?: string): Promise<boolean> {
  const currentToken = useAuthStore.getState().accessToken;
  if (requestToken !== undefined && requestToken !== currentToken) {
    return false;
  }
  if (!currentToken || currentToken === refreshedAccessToken) {
    await logout();
    return false;
  }
  const refreshed = await refreshOnce();
  if (!refreshed) {
    await logout();
  }
  return refreshed;
}

function refreshOnce(): Promise<boolean> {
  if (refreshTask) {
    return refreshTask;
  }
  refreshTask = refreshAndRemember().finally(() => {
    refreshTask = null;
  });
  return refreshTask;
}

async function unregisterCurrentPushToken(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  const auth = useAuthStore.getState();
  if (!auth.accessToken || (auth.activeRole !== 'coach' && auth.activeRole !== 'client')) {
    return;
  }
  try {
    const mod = await import('./push-registration');
    await mod.unregisterPushToken({ accessToken: auth.accessToken, activeRole: auth.activeRole });
  } catch {
    return;
  }
}

async function refreshAndRemember(): Promise<boolean> {
  const { data, error } = await getSupabaseClient().auth.refreshSession();
  const nextToken = data.session?.access_token;
  if (error || !nextToken) {
    return false;
  }
  refreshedAccessToken = nextToken;
  return true;
}
