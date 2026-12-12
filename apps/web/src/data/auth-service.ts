import { emailFromAccessToken, validateNewPassword } from '@trainerpro/shared';
import { useAuthStore } from '../store/auth.store';
import { createApiClient } from './api-client';
import { createSupabaseClient } from './supabase-client';

export type LoginResult = {
  accessToken: string;
};

export async function loginWithPassword(email: string, password: string): Promise<LoginResult> {
  const supabase = createSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    throw new Error(error.message);
  }
  const accessToken = data.session?.access_token;
  if (!accessToken) {
    throw new Error('Missing access token');
  }
  return { accessToken };
}

export type PasswordRecoveryInput = {
  accessToken: string;
  password: string;
  refreshToken: string;
};

export async function requestPasswordReset(email: string): Promise<void> {
  const supabase = createSupabaseClient();
  const redirectTo = (globalThis as { location?: { origin?: string } }).location?.origin;
  const { error } = await supabase.auth.resetPasswordForEmail(email, redirectTo ? { redirectTo } : undefined);
  if (error) {
    throw new Error(error.message);
  }
}

/** Abre la sesión temporal del enlace, fija la contraseña nueva y cierra esa sesión. */
export async function completePasswordRecovery(input: PasswordRecoveryInput): Promise<void> {
  const supabase = createSupabaseClient();
  const opened = await supabase.auth.setSession({ access_token: input.accessToken, refresh_token: input.refreshToken });
  if (opened.error) {
    throw new Error(opened.error.message);
  }
  const email = emailFromAccessToken(input.accessToken) ?? undefined;
  assertAcceptablePassword(input.password, email);
  await savePasswordOnServer(input.accessToken, input.password);
  await supabase.auth.signOut();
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
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}
