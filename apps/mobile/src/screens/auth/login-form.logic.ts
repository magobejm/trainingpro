import { mapLoginError } from '@trainerpro/shared';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ResetNotice = { isError: boolean; text: string };

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

export function readAppVersion(version: string | null | undefined): string | null {
  const trimmed = version?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

export function readResetNotice(
  state: { error?: unknown; isError: boolean; isPending: boolean; isSuccess: boolean },
  t: (key: string) => string,
): ResetNotice | null {
  if (state.isPending) return { isError: false, text: t('auth.login.forgot.sending') };
  if (state.isSuccess) return { isError: false, text: t('auth.login.forgot.sent') };
  if (state.isError) return { isError: true, text: mapLoginError(state.error, t) ?? t('auth.login.forgot.error') };
  return null;
}
