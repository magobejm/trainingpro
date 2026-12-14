import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { VerifyCaptchaService } from '../application/verify-captcha.service';

@Controller('auth')
export class CaptchaController {
  constructor(private readonly captcha: VerifyCaptchaService) {}

  @Post('captcha')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  verify(@Body() body: unknown): Promise<{ ok: true }> {
    return this.captcha.verify(body);
  }
}
