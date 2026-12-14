export const MIN_PASSWORD_LENGTH = 12;
/** bcrypt solo usa los primeros 72 bytes; una contraseña más larga se truncaría sin avisar. */
export const MAX_PASSWORD_BYTES = 72;

export type RecoveryHash =
  | { status: 'none' }
  | { status: 'invalid' }
  | { accessToken: string; refreshToken: string; status: 'ready' };

export type PasswordIssue = 'containsEmail' | 'mismatch' | 'needsLetterDigit' | 'tooCommon' | 'tooLong' | 'tooShort';

export type PasswordCheck = {
  email?: string;
};

export const PASSWORD_ISSUE_I18N: Record<PasswordIssue, string> = {
  containsEmail: 'auth.reset.containsEmail',
  mismatch: 'auth.reset.mismatch',
  needsLetterDigit: 'auth.reset.needsLetterDigit',
  tooCommon: 'auth.reset.tooCommon',
  tooLong: 'auth.reset.tooLong',
  tooShort: 'auth.reset.tooShort',
};

const COMMON_PASSWORDS = new Set([
  '123456789012',
  'abc123456789',
  'admin1234567',
  'changeme1234',
  'iloveyou1234',
  'letmein12345',
  'passw0rd1234',
  'password1234',
  'password12345',
  'qwerty123456',
  'qwertyuiop12',
  'trainerpro123',
  'welcome12345',
]);

/** Lee el fragmento (#...) con el que Supabase devuelve al usuario desde el correo de recuperación. */
export function parseRecoveryHash(hash: string): RecoveryHash {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  if (params.get('type') === 'recovery') {
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    return accessToken && refreshToken ? { accessToken, refreshToken, status: 'ready' } : { status: 'invalid' };
  }
  return params.has('error') || params.has('error_code') ? { status: 'invalid' } : { status: 'none' };
}

/**
 * Lee un enlace completo. Los tokens van en el fragmento; si el sistema se lo queda,
 * también se aceptan en la query.
 */
export function parseRecoveryUrl(url: string): RecoveryHash {
  const hashIndex = url.indexOf('#');
  if (hashIndex >= 0) {
    return parseRecoveryHash(url.slice(hashIndex));
  }
  const queryIndex = url.indexOf('?');
  if (queryIndex >= 0) {
    return parseRecoveryHash(url.slice(queryIndex + 1));
  }
  return { status: 'none' };
}

export function validateNewPassword(
  password: string,
  confirmation: string,
  check: PasswordCheck = {},
): PasswordIssue | null {
  const issue = passwordPolicyIssue(password, check.email);
  if (issue) return issue;
  return password === confirmation ? null : 'mismatch';
}

export function passwordIssueField(issue: PasswordIssue): 'confirmation' | 'password' {
  return issue === 'mismatch' ? 'confirmation' : 'password';
}

/** Lee el email de un JWT de acceso sin verificar la firma: solo sirve para la comprobación en el cliente. */
export function emailFromAccessToken(token: string): string | null {
  const payload = readTokenPayload(token);
  return typeof payload?.email === 'string' ? payload.email : null;
}

/** La contraseña temporal deja esta marca en el JWT hasta que el servidor la retira. */
export function mustChangePassword(accessToken: string): boolean {
  const payload = readTokenPayload(accessToken);
  const metadata = payload?.app_metadata;
  if (!metadata || typeof metadata !== 'object') return false;
  return (metadata as { must_change_password?: unknown }).must_change_password === true;
}

function readTokenPayload(token: string): { app_metadata?: unknown; email?: unknown } | null {
  const segment = token.split('.')[1];
  if (!segment) return null;
  try {
    return JSON.parse(decodeBase64Url(segment)) as { app_metadata?: unknown; email?: unknown };
  } catch {
    return null;
  }
}

function passwordPolicyIssue(password: string, email?: string): PasswordIssue | null {
  if (password.length < MIN_PASSWORD_LENGTH) return 'tooShort';
  if (utf8Size(password) > MAX_PASSWORD_BYTES) return 'tooLong';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'needsLetterDigit';
  if (COMMON_PASSWORDS.has(password.toLowerCase())) return 'tooCommon';
  if (email && passwordContainsEmail(password, email)) return 'containsEmail';
  return null;
}

function passwordContainsEmail(password: string, email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  const haystack = password.toLowerCase();
  if (haystack.includes(normalized)) return true;
  const local = normalized.split('@')[0] ?? '';
  return local.length >= 3 && haystack.includes(local);
}

function utf8Size(value: string): number {
  return new TextEncoder().encode(value).length;
}

function decodeBase64Url(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  if (typeof globalThis.atob !== 'function') return '';
  return globalThis.atob(padded);
}
