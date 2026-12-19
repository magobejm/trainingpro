import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { GetMeUseCase } from '../application/get-me.usecase';
import { AuthGuard } from '../../auth/presentation/guards/auth.guard';
import type { HttpAuthRequest } from '../../auth/presentation/http-auth-request';

@Controller('users')
export class UsersController {
  constructor(private readonly getMeUseCase: GetMeUseCase) {}

  @Get('me')
  @UseGuards(AuthGuard)
  async getMe(@Req() request: HttpAuthRequest): Promise<{ email: string; roles: string[] }> {
    const user = request.user;
    if (!user) {
      return {
        email: '',
        roles: [],
      };
    }
    const profile = await this.getMeUseCase.execute(user);
    return {
      email: profile.email,
      roles: profile.roles,
    };
  }
}
