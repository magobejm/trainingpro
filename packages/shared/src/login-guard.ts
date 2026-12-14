import { PASSWORD_ISSUE_I18N, type PasswordIssue } from './password-recovery';

export const LOGIN_FAILURES_BEFORE_CAPTCHA = 5;

const PREFIX = 'trainerpro.login.failures:';
const memory = new Map<string, number>();

export function loginCaptchaRequired(failures: number): boolean {
  return failures >= LOGIN_FAILURES_BEFORE_CAPTCHA;
}

const CAPTCHA_ERRORS = new Set(['captcha_failed', 'captcha_required']);

export function isAuthRateLimited(message: string): boolean {
  return /rate limit|too many requests|over_request_rate_limit|429/i.test(message);
}

export function mapLoginError(caught: unknown, translate: (key: string) => string): string | null {
  if (!caught) return null;
  const message = caught instanceof Error ? caught.message : '';
  if (!message) return translate('auth.login.error');
  if (CAPTCHA_ERRORS.has(message)) return translate('auth.login.captchaRequired');
  if (isAuthRateLimited(message)) return translate('auth.login.tooManyAttempts');
  if (isPasswordIssue(message)) return translate(PASSWORD_ISSUE_I18N[message]);
  if (isInvalidCredentials(message)) return translate('auth.login.invalidCredentials');
  if (isNetworkFailure(message)) return translate('auth.login.network');
  return translate('auth.login.error');
}

function isPasswordIssue(message: string): message is PasswordIssue {
  return Object.prototype.hasOwnProperty.call(PASSWORD_ISSUE_I18N, message);
}

function isInvalidCredentials(message: string): boolean {
  return /invalid login credentials|invalid_credentials|invalid grant|email not confirmed|user not found/i.test(message);
}

function isNetworkFailure(message: string): boolean {
  return /network request failed|failed to fetch|fetch failed|load failed|network error/i.test(message);
}

export function readLoginFailures(email: string): number {
  return readCount(storageKey(email));
}

export function recordLoginFailure(email: string): number {
  const next = readLoginFailures(email) + 1;
  writeCount(storageKey(email), next);
  return next;
}

export function clearLoginFailures(email: string): void {
  writeCount(storageKey(email), 0);
}

function storageKey(email: string): string {
  return `${PREFIX}${email.trim().toLowerCase()}`;
}

function readCount(id: string): number {
  const stored = readStored(id);
  if (stored !== null) return stored;
  return memory.get(id) ?? 0;
}

function writeCount(id: string, value: number): void {
  memory.set(id, value);
  writeStored(id, value);
}

function readStored(id: string): number | null {
  try {
    const raw = globalThis.sessionStorage?.getItem(id);
    if (raw == null) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeStored(id: string, value: number): void {
  try {
    if (value <= 0) {
      globalThis.sessionStorage?.removeItem(id);
      return;
    }
    globalThis.sessionStorage?.setItem(id, String(value));
  } catch {
    // El navegador puede bloquear sessionStorage. La memoria de la pestaña sigue contando.
  }
}
