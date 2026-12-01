import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, UseGuards } from '@nestjs/common';
import { Roles } from '../../../auth/presentation/decorators/roles.decorator';
import { AuthGuard } from '../../../auth/presentation/guards/auth.guard';
import { RolesGuard } from '../../../auth/presentation/guards/roles.guard';
import { ClientOwnershipGuard } from '../guards/client-ownership.guard';
import { UpdateRoutineDayColorDto } from '../dto/routine-day-color.dto';
import { ClientRoutineColorsService } from '../../application/services/client-routine-colors.service';

@Controller('clients/:clientId/routine-day-colors')
@UseGuards(AuthGuard, RolesGuard, ClientOwnershipGuard)
@Roles('coach')
export class ClientRoutineColorsController {
  constructor(private readonly colors: ClientRoutineColorsService) {}

  @Get()
  list(@Param('clientId', ParseUUIDPipe) clientId: string) {
    return this.colors.list(clientId);
  }

  @Patch(':planDayId')
  save(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('planDayId', ParseUUIDPipe) planDayId: string,
    @Body() body: UpdateRoutineDayColorDto,
  ) {
    return this.colors.save(clientId, planDayId, body.color);
  }
}
