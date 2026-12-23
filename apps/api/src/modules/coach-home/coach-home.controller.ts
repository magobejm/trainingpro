import { BadRequestException, Body, Controller, Delete, Get, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { followupDateSchema, SNOOZABLE_CATEGORIES } from '@trainerpro/shared';
import { z } from 'zod';
import { readAuthContext } from '../../common/auth-context/read-auth-context';
import { Roles } from '../auth/presentation/decorators/roles.decorator';
import { AuthGuard } from '../auth/presentation/guards/auth.guard';
import { RolesGuard } from '../auth/presentation/guards/roles.guard';
import type { HttpAuthRequest } from '../auth/presentation/http-auth-request';
import { CoachTriageService } from './coach-triage.service';
import { TriageSnoozeService } from './triage-snooze.service';

const categorySchema = z.enum(SNOOZABLE_CATEGORIES);
const itemKeySchema = z.string().min(1).max(64);
const snoozeSchema = z.object({
  category: categorySchema,
  clientId: z.string().uuid(),
  itemKey: itemKeySchema,
  today: followupDateSchema.optional(),
});

@Controller('coach')
@UseGuards(AuthGuard, RolesGuard)
@Roles('coach')
export class CoachHomeController {
  constructor(
    private readonly triage: CoachTriageService,
    private readonly snoozes: TriageSnoozeService,
  ) {}

  @Post('triage/snooze')
  snooze(@Req() request: HttpAuthRequest, @Body() body: unknown) {
    const parsed = snoozeSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException('Invalid snooze');
    return this.snoozes.snooze(readAuthContext(request), parsed.data);
  }

  @Delete('triage/snooze')
  undoSnooze(@Req() request: HttpAuthRequest, @Query('category') category?: string, @Query('itemKey') itemKey?: string) {
    const parsedCategory = categorySchema.safeParse(category);
    const parsedKey = itemKeySchema.safeParse(itemKey);
    if (!parsedCategory.success || !parsedKey.success) throw new BadRequestException('Invalid snooze');
    return this.snoozes.undo(readAuthContext(request), parsedCategory.data, parsedKey.data);
  }

  @Get('triage')
  triageToday(@Req() request: HttpAuthRequest, @Query('today') today?: string) {
    if (today !== undefined && !followupDateSchema.safeParse(today).success) throw new BadRequestException('Invalid date');
    return this.triage.execute(readAuthContext(request), today);
  }

  @Put('triage/collapsed')
  setCollapsed(@Req() request: HttpAuthRequest, @Body() body: { collapsed?: unknown }) {
    const list = body?.collapsed;
    if (!Array.isArray(list) || list.length > 20 || list.some((id) => typeof id !== 'string')) {
      throw new BadRequestException('collapsed must be a list of category ids');
    }
    return this.triage.setCollapsed(readAuthContext(request), list as string[]);
  }
}
