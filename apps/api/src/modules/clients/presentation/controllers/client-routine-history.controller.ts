import { Controller, Get, NotFoundException, Param, ParseUUIDPipe, Query, UseGuards } from '@nestjs/common';
import { normalizeRoutineSetVariables, compareRoutineContent } from '@trainerpro/shared';
import { z } from 'zod';
import { PrismaService } from '../../../../common/prisma/prisma.service';
import { Roles } from '../../../auth/presentation/decorators/roles.decorator';
import { AuthGuard } from '../../../auth/presentation/guards/auth.guard';
import { RolesGuard } from '../../../auth/presentation/guards/roles.guard';
import { ClientOwnershipGuard } from '../guards/client-ownership.guard';
import { ClientIdParamDto } from '../dto/client-id-param.dto';
import { readRoutineContent } from '../../../plans/infra/prisma/routine-revision.prisma';

@Controller('clients/:clientId/routine-assignments')
@UseGuards(AuthGuard, RolesGuard, ClientOwnershipGuard)
@Roles('coach')
export class ClientRoutineHistoryController {
  constructor(private readonly db: PrismaService) {}

  @Get('current')
  async current(@Param() params: ClientIdParamDto) {
    const client = await this.db.client.findUniqueOrThrow({
      where: { id: params.clientId },
      include: { activeRoutineAssignment: { include: { revision: true } } },
    });
    const content =
      normalizeRoutineSetVariables(client.activeRoutineAssignment?.revision.content) ??
      (client.trainingPlanId ? await readRoutineContent(this.db, client.trainingPlanId) : null);
    return content && typeof content === 'object' ? this.withOwnDays(params.clientId, content) : content;
  }

  /** Adds the days the coach created only for this client, so the calendar can schedule them. */
  private async withOwnDays<T extends object>(clientId: string, content: T): Promise<T> {
    const routine = await this.db.clientRoutine.findFirst({
      select: { baseTemplateId: true, sourceTemplateId: true },
      where: { archivedAt: null, clientId },
    });
    const days = (content as { days?: Array<{ dayIndex: number }> }).days;
    if (!routine || !Array.isArray(days)) return content;
    const library = await this.db.planDay.findMany({
      distinct: ['dayIndex'],
      select: { dayIndex: true },
      where: { templateId: routine.sourceTemplateId },
    });
    const known = new Set(library.map((row) => row.dayIndex));
    const own = await this.db.planDay.findMany({
      select: { id: true },
      where: { archivedAt: null, revisionVersion: 1, templateId: routine.baseTemplateId },
    });
    if (own.length === 0) return content;
    const base = (await readRoutineContent(this.db, routine.baseTemplateId)) as unknown as {
      days?: Array<{ dayIndex: number }>;
    };
    const extra = (base.days ?? []).filter((day) => !known.has(day.dayIndex));
    return extra.length ? { ...content, days: [...days, ...extra].sort((a, b) => a.dayIndex - b.dayIndex) } : content;
  }

  @Get()
  async list(@Param() params: ClientIdParamDto, @Query('before') rawBefore?: string) {
    const before = z.string().uuid().optional().parse(rawBefore);
    const cursor = before
      ? await this.db.routineAssignment.findFirst({ where: { id: before, clientId: params.clientId } })
      : null;
    if (before && !cursor) throw new NotFoundException('Assignment not found');
    const client = await this.db.client.findUniqueOrThrow({ where: { id: params.clientId } });
    const rows = await this.db.routineAssignment.findMany({
      where: { clientId: params.clientId },
      include: { revision: { select: { name: true, templateId: true, version: true } } },
      orderBy: [{ appliedAt: 'desc' }, { id: 'desc' }],
      take: 21,
      ...(cursor ? { cursor: { id: cursor.id }, skip: 1 } : {}),
    });
    return {
      items: rows.slice(0, 20).map((row) => ({
        id: row.id,
        name: row.revision.name,
        templateId: row.revision.templateId,
        version: row.revision.version,
        appliedAt: row.appliedAt.toISOString(),
        initial: row.initial,
        active: row.id === client.activeRoutineAssignmentId,
      })),
      nextCursor: rows.length > 20 ? rows[19]!.id : null,
    };
  }

  @Get(':assignmentId')
  async detail(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
  ) {
    const row = await this.db.routineAssignment.findFirst({
      where: { id: assignmentId, clientId },
      include: { revision: true },
    });
    if (!row) throw new NotFoundException('Assignment not found');
    const client = await this.db.client.findUniqueOrThrow({
      where: { id: clientId },
      include: { activeRoutineAssignment: { include: { revision: true } } },
    });
    return {
      content: normalizeRoutineSetVariables(row.revision.content),
      comparison: compareRoutineContent(
        normalizeRoutineSetVariables(row.revision.content),
        normalizeRoutineSetVariables(client.activeRoutineAssignment?.revision.content) ?? null,
      ),
    };
  }
}
