import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { VerifyCaptchaService } from '../../src/modules/auth/application/verify-captcha.service';

describe('VerifyCaptchaService', () => {
  const previousSecret = process.env.TURNSTILE_SECRET_KEY;
  const previousFetch = global.fetch;

  afterEach(() => {
    if (previousSecret === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = previousSecret;
    global.fetch = previousFetch;
  });

  it('refuses to run when the secret is missing', async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    const service = new VerifyCaptchaService();
    await expect(service.verify({ token: 'abc' })).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('rejects a token the provider does not accept', async () => {
    process.env.TURNSTILE_SECRET_KEY = 'secret';
    global.fetch = jest.fn().mockResolvedValue({ json: async () => ({ success: false }), ok: true }) as typeof fetch;
    const service = new VerifyCaptchaService();
    await expect(service.verify({ token: 'abc' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('accepts a token the provider marks as valid', async () => {
    process.env.TURNSTILE_SECRET_KEY = 'secret';
    global.fetch = jest.fn().mockResolvedValue({ json: async () => ({ success: true }), ok: true }) as typeof fetch;
    const service = new VerifyCaptchaService();
    await expect(service.verify({ token: 'abc' })).resolves.toEqual({ ok: true });
  });
});
