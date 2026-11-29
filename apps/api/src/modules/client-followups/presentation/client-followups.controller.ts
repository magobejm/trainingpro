import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { createClientFollowupSchema } from '@trainerpro/shared';
import { readAuthContext } from '../../../common/auth-context/read-auth-context';
import { Roles } from '../../auth/presentation/decorators/roles.decorator';
import { AuthGuard } from '../../auth/presentation/guards/auth.guard';
import { RolesGuard } from '../../auth/presentation/guards/roles.guard';
import type { HttpAuthRequest } from '../../auth/presentation/http-auth-request';
import { ClientFollowupsRepository } from '../infra/client-followups.repository';

@Controller('clients/:clientId/followups')
@UseGuards(AuthGuard, RolesGuard)
@Roles('coach')
export class ClientFollowupsController {
  constructor(private readonly followups: ClientFollowupsRepository) {}

  @Get()
  list(@Param('clientId', ParseUUIDPipe) clientId: string, @Req() request: HttpAuthRequest) {
    return this.followups.list(readAuthContext(request), clientId);
  }

  @Post()
  create(@Param('clientId', ParseUUIDPipe) clientId: string, @Body() body: unknown, @Req() request: HttpAuthRequest) {
    const parsed = createClientFollowupSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException('Invalid follow-up date, note or request id');
    return this.followups.create(readAuthContext(request), clientId, parsed.data);
  }

  @Post(':id/complete')
  complete(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: HttpAuthRequest,
  ) {
    return this.followups.complete(readAuthContext(request), clientId, id);
  }
}
