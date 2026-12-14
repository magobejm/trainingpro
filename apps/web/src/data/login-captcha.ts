import { readFrontEnv } from './env';

export function readTurnstileSiteKey(): string {
  return readFrontEnv().EXPO_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? '';
}

export function captchaConfigured(): boolean {
  return readTurnstileSiteKey().length > 0;
}

export async function verifyLoginCaptcha(token: string): Promise<void> {
  const base = (readFrontEnv().EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8080').replace(/\/$/, '');
  const response = await fetch(`${base}/auth/captcha`, {
    body: JSON.stringify({ token }),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error('captcha_failed');
  }
}
