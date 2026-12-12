import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

@Injectable()
export class VerifyCaptchaService {
  async verify(body: unknown): Promise<{ ok: true }> {
    const token = readToken(body);
    const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
    if (!secret) {
      throw new ServiceUnavailableException('captcha_unconfigured');
    }
    const response = await fetch(SITEVERIFY_URL, {
      body: JSON.stringify({ response: token, secret }),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    });
    const payload = (await response.json()) as { success?: boolean };
    if (!response.ok || !payload.success) {
      throw new BadRequestException('captcha_failed');
    }
    return { ok: true };
  }
}

function readToken(body: unknown): string {
  const token = body && typeof body === 'object' && 'token' in body ? body.token : undefined;
  if (typeof token !== 'string' || token.length === 0) {
    throw new BadRequestException('captcha_failed');
  }
  return token;
}
