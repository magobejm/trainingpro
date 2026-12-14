import { Module } from '@nestjs/common';
import { AuthTokenService } from './application/auth-token.service';
import { ReplacePasswordService } from './application/replace-password.service';
import { VerifyCaptchaService } from './application/verify-captcha.service';
import { TOKEN_VERIFIER } from './domain/token-verifier.token';
import { SupabaseJwtVerifier } from './infra/supabase/supabase-jwt-verifier';
import { CaptchaController } from './presentation/captcha.controller';
import { AuthGuard } from './presentation/guards/auth.guard';
import { PasswordController } from './presentation/password.controller';
import { RolesGuard } from './presentation/guards/roles.guard';

@Module({
  controllers: [CaptchaController, PasswordController],
  providers: [
    SupabaseJwtVerifier,
    {
      provide: TOKEN_VERIFIER,
      useExisting: SupabaseJwtVerifier,
    },
    AuthTokenService,
    ReplacePasswordService,
    VerifyCaptchaService,
    AuthGuard,
    RolesGuard,
  ],
  exports: [AuthGuard, RolesGuard, AuthTokenService],
})
export class AuthModule {}
