import { Body, Controller, Post, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ReplacePasswordService } from '../application/replace-password.service';
import { AuthGuard } from './guards/auth.guard';
import type { HttpAuthRequest } from './http-auth-request';

@Controller('auth')
@UseGuards(AuthGuard)
export class PasswordController {
  constructor(private readonly passwords: ReplacePasswordService) {}

  @Post('password')
  replace(@Req() request: HttpAuthRequest, @Body() body: unknown): Promise<{ updated: true }> {
    const user = request.user;
    if (!user) {
      throw new UnauthorizedException('Missing authenticated user');
    }
    return this.passwords.replace(user, body);
  }
}
