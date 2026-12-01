/* eslint-disable max-lines-per-function */
import { randomUUID } from 'crypto';
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { assertExpectedTemplateVersion } from '../template-save.policy';
import { isUniqueViolation } from '../../../../common/prisma/unique-violation';
import { Role } from '@prisma/client';
import { Prisma } from '@prisma/client';
import type { AuthContext } from '../../../../common/auth-context/auth-context';
import { PrismaService } from '../../../../common/prisma/prisma.service';
import { UpsertWarmupTemplateDto } from '../../presentation/dto/upsert-warmup-template.dto';
import { completeQueryPage, queryPageWindow } from '../../../../common/pagination/page-query';
import { normalizeSearch } from '../../../../common/text/normalize-search';

type Input = {
  clientSaveId?: string;
  expectedTemplateVersion?: number;
  groups?: UpsertWarmupTemplateDto['groups'];
  items: UpsertWarmupTemplateDto['items'];
  name: string;
};
type TemplateRow = {
  coachMembershipId: null | string;
  createdAt: Date;
  id: string;
  name: string;
  scope: 'COACH' | 'GLOBAL';
  templateVersion: number;
  updatedAt: Date;
};

@Injectable()
export class WarmupTemplatesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(context: AuthContext, input: Input) {
    const membership = await this.resolveCoachMembership(context);
    const existingId = await this.findByClientSaveId(membership.id, input.clientSaveId);
    if (existingId) return this.getOne(context, existingId);
    const templateId = randomUUID();
    try {
      await this.prisma.$transaction(async (tx) => {
        await this.insertWarmupTemplate(templateId, membership, context, input, tx);
        await this.replaceItems(templateId, input.items, input.groups, tx);
      });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      const savedId = await this.findByClientSaveId(membership.id, input.clientSaveId);
      if (!savedId) throw error;
      return this.getOne(context, savedId);
    }
    return this.getOne(context, templateId);
  }

  private async insertWarmupTemplate(
    templateId: string,
    membership: { id: string; organizationId: string },
    context: AuthContext,
    input: Input,
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<void> {
    await client.$executeRawUnsafe(
      `INSERT INTO warmup_template (
        id, scope, organization_id, coach_membership_id, name, template_version,
        created_by, updated_by, updated_at, client_save_id
      ) VALUES ($1::uuid, 'COACH', $2::uuid, $3::uuid, $4, 1, $5::uuid, $5::uuid, now(), $6::uuid)`,
      templateId,
      membership.organizationId,
      membership.id,
      input.name.trim(),
      context.subject,
      input.clientSaveId ?? null,
    );
  }

  async list(context: AuthContext, options?: { cursor?: string; limit?: number; search?: string; summary?: boolean }) {
    const membership = await this.resolveCoachMembership(context);
    if (options?.limit) return this.listPage(membership.id, { ...options, limit: options.limit });
    const rows = await this.prisma.$queryRawUnsafe<TemplateRow[]>(
      `SELECT
        id,
        coach_membership_id AS "coachMembershipId",
        name,
        scope,
        template_version AS "templateVersion",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM warmup_template
      WHERE archived_at IS NULL
        AND is_revision = false
        AND (coach_membership_id = $1::uuid OR scope = 'GLOBAL')
      ORDER BY lower(name) ASC`,
      membership.id,
    );
    if (options?.summary) {
      return rows.map((row) => ({
        ...row,
        items: [],
      }));
    }
    if (rows.length === 0) {
      return [];
    }
    const templateIds = rows.map((row) => row.id);
    const [items, groups] = await this.loadDetailsForMany(templateIds);
    const itemsByTemplate = groupBy(items, 'templateId');
    const groupsByTemplate = groupBy(groups, 'templateId');
    return rows.map((row) => ({
      ...row,
      groups: (groupsByTemplate.get(row.id) ?? []).map(stripTemplateId),
      items: (itemsByTemplate.get(row.id) ?? []).map(stripTemplateId),
    }));
  }

  private async listPage(
    membershipId: string,
    options: { cursor?: string; limit: number; search?: string; summary?: boolean },
  ) {
    const { after: cursor, take } = queryPageWindow(options);
    const clauses = [
      Prisma.sql`archived_at IS NULL`,
      Prisma.sql`is_revision = false`,
      Prisma.sql`(coach_membership_id = ${membershipId}::uuid OR scope = 'GLOBAL')`,
    ];
    const needle = options.search ? normalizeSearch(options.search) : undefined;
    if (needle) clauses.push(Prisma.sql`normalize_search(name) LIKE ${`%${needle}%`}`);
    if (cursor)
      clauses.push(Prisma.sql`(
      normalize_search(name) COLLATE "C" > ${cursor.sort} COLLATE "C" OR
      (normalize_search(name) COLLATE "C" = ${cursor.sort} COLLATE "C" AND
        id::text COLLATE "C" > ${cursor.id} COLLATE "C")
    )`);
    return this.prisma.$transaction(
      async (tx) => {
        const candidates = await tx.$queryRaw<Array<{ id: string; sort: string }>>(Prisma.sql`
        SELECT id::text AS id, normalize_search(name) AS sort FROM warmup_template
        WHERE ${Prisma.join(clauses, ' AND ')}
        ORDER BY normalize_search(name) COLLATE "C" ASC, id::text COLLATE "C" ASC
        LIMIT ${take!}
      `);
        const page = completeQueryPage(candidates, options, {
          direction: 'asc',
          id: (row) => row.id,
          sort: (row) => row.sort,
        });
        const visible = page.items;
        if (!visible.length) return { items: [], nextCursor: null };
        const templateIds = visible.map(({ id }) => id);
        const rows = await tx.$queryRaw<TemplateRow[]>(Prisma.sql`
        SELECT id, coach_membership_id AS "coachMembershipId", name, scope,
          template_version AS "templateVersion", created_at AS "createdAt", updated_at AS "updatedAt"
        FROM warmup_template WHERE id IN (${Prisma.join(templateIds.map((id) => Prisma.sql`${id}::uuid`))})
      `);
        const byId = new Map(rows.map((row) => [row.id, row]));
        let items: Array<Record<string, unknown>> = visible.flatMap(({ id }) => {
          const row = byId.get(id);
          return row ? [{ ...row, items: [], ...(options.summary ? {} : { groups: [] }) }] : [];
        });
        if (!options.summary && items.length) {
          const [details, groups] = await this.loadDetailsForMany(templateIds, tx);
          const itemsByTemplate = groupBy(details, 'templateId');
          const groupsByTemplate = groupBy(groups, 'templateId');
          items = items.map((row) => {
            const id = row.id as string;
            return {
              ...row,
              groups: (groupsByTemplate.get(id) ?? []).map(stripTemplateId),
              items: (itemsByTemplate.get(id) ?? []).map(stripTemplateId),
            };
          });
        }
        return {
          items,
          nextCursor: page.nextCursor ?? null,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async getOne(context: AuthContext, templateId: string) {
    const membership = await this.resolveCoachMembership(context);
    const rows = await this.prisma.$queryRawUnsafe<TemplateRow[]>(
      `SELECT
        id,
        coach_membership_id AS "coachMembershipId",
        name,
        scope,
        template_version AS "templateVersion",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM warmup_template
      WHERE id = $1::uuid
        AND archived_at IS NULL
        AND (coach_membership_id = $2::uuid OR scope = 'GLOBAL')`,
      templateId,
      membership.id,
    );
    const row = rows[0];
    if (!row) {
      throw new NotFoundException('Warmup template not found');
    }
    const [items, groups] = await this.loadDetails(row.id);
    return { ...row, groups: groups.map(stripTemplateId), items: items.map(stripTemplateId) };
  }

  async update(context: AuthContext, templateId: string, input: Input) {
    await this.assertMutableTemplate(context, templateId);
    await this.prisma.$transaction(async (tx) => {
      await this.assertCurrentVersion(templateId, input.expectedTemplateVersion, tx);
      const updated = await tx.$executeRawUnsafe(
        `UPDATE warmup_template
         SET name = $1, template_version = template_version + 1, updated_at = now()
         WHERE id = $2::uuid
           AND archived_at IS NULL
           AND ($3::int IS NULL OR template_version = $3::int)`,
        input.name.trim(),
        templateId,
        input.expectedTemplateVersion ?? null,
      );
      if (updated === 0) {
        await this.assertCurrentVersion(templateId, input.expectedTemplateVersion, tx);
        throw new NotFoundException('Warmup template not found');
      }
      await this.replaceItems(templateId, input.items, input.groups, tx);
    });
    return this.getOne(context, templateId);
  }

  /** Copies a visible warmup (global or own) into a new template owned by the coach. */
  async copy(context: AuthContext, templateId: string, name: string) {
    const source = await this.getOne(context, templateId);
    return this.create(context, {
      name,
      groups: source.groups as unknown as Input['groups'],
      items: source.items as unknown as Input['items'],
    });
  }

  async delete(context: AuthContext, templateId: string): Promise<void> {
    await this.assertMutableTemplate(context, templateId);
    const usedInRoutines = await this.prisma.planDayWarmup.count({
      where: { warmupTemplateId: templateId, planDay: { archivedAt: null, template: { archivedAt: null } } },
    });
    if (usedInRoutines > 0) throw new ConflictException('Library item is in use by active routines');
    await this.prisma.$executeRawUnsafe(`UPDATE warmup_template SET archived_at = now() WHERE id = $1::uuid`, templateId);
  }

  private async loadTemplate(templateId: string) {
    const [templates, [items, groups]] = await Promise.all([
      this.prisma.$queryRawUnsafe<TemplateRow[]>(
        `SELECT
          id,
          coach_membership_id AS "coachMembershipId",
          name,
          scope,
          template_version AS "templateVersion",
          created_at AS "createdAt",
          updated_at AS "updatedAt"
        FROM warmup_template
        WHERE id = $1::uuid`,
        templateId,
      ),
      this.loadDetails(templateId),
    ]);
    const template = templates[0];
    if (!template) {
      throw new NotFoundException('Warmup template not found');
    }
    return { ...template, groups: groups.map(stripTemplateId), items: items.map(stripTemplateId) };
  }

  private loadDetails(templateId: string): Promise<[Array<Record<string, unknown>>, Array<Record<string, unknown>>]> {
    return this.loadDetailsForMany([templateId]);
  }

  private loadDetailsForMany(
    templateIds: string[],
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<[Array<Record<string, unknown>>, Array<Record<string, unknown>>]> {
    return Promise.all([
      client.$queryRawUnsafe<Array<Record<string, unknown>>>(
        `SELECT
          template_id AS "templateId",
          block_type AS "blockType",
          cardio_method_library_id AS "cardioMethodLibraryId",
          display_name AS "displayName",
          duration_minutes AS "durationMinutes",
          exercise_library_id AS "exerciseLibraryId",
          group_id AS "groupId",
          isometric_exercise_library_id AS "isometricExerciseLibraryId",
          metadata_json AS "metadataJson",
          notes,
          plio_exercise_library_id AS "plioExerciseLibraryId",
          reps_max AS "repsMax",
          reps_min AS "repsMin",
          rest_seconds AS "restSeconds",
          rounds_planned AS "roundsPlanned",
          sets_planned AS "setsPlanned",
          sort_order AS "sortOrder",
          sport_library_id AS "sportLibraryId",
          target_rir AS "targetRir",
          target_rpe AS "targetRpe",
          mobility_exercise_library_id AS "mobilityExerciseLibraryId",
          work_seconds AS "workSeconds"
        FROM warmup_template_item
        WHERE template_id = ANY($1::uuid[]) AND archived_at IS NULL
        ORDER BY template_id, sort_order ASC`,
        templateIds,
      ),
      client.$queryRawUnsafe<Array<Record<string, unknown>>>(
        `SELECT
          template_id AS "templateId",
          id,
          group_type AS "groupType",
          note,
          sort_order AS "sortOrder"
        FROM warmup_template_group
        WHERE template_id = ANY($1::uuid[])
        ORDER BY template_id, sort_order ASC`,
        templateIds,
      ),
    ]);
  }

  private async assertOwnedTemplate(context: AuthContext, templateId: string): Promise<void> {
    const membership = await this.resolveCoachMembership(context);
    const rows = await this.prisma.$queryRawUnsafe<{ id: string }[]>(
      `SELECT id
       FROM warmup_template
       WHERE id = $1::uuid
         AND archived_at IS NULL
         AND coach_membership_id = $2::uuid`,
      templateId,
      membership.id,
    );
    if (!rows[0]?.id) {
      throw new NotFoundException('Warmup template not found');
    }
  }

  private async assertMutableTemplate(context: AuthContext, templateId: string): Promise<void> {
    const membership = await this.resolveCoachMembership(context);
    const rows = await this.prisma.$queryRawUnsafe<{ id: string; scope: 'COACH' | 'GLOBAL' }[]>(
      `SELECT id, scope
       FROM warmup_template
       WHERE id = $1::uuid
         AND is_revision = false
         AND archived_at IS NULL
         AND (coach_membership_id = $2::uuid OR scope = 'GLOBAL')`,
      templateId,
      membership.id,
    );
    const template = rows[0];
    if (!template) {
      throw new NotFoundException('Warmup template not found');
    }
    if (template.scope === 'GLOBAL') {
      throw new ForbiddenException('Global warmup templates are read-only');
    }
    await this.assertOwnedTemplate(context, templateId);
  }

  private async findByClientSaveId(coachMembershipId: string, clientSaveId?: string): Promise<string | null> {
    if (!clientSaveId) return null;
    const rows = await this.prisma.$queryRawUnsafe<{ id: string }[]>(
      `SELECT id
       FROM warmup_template
       WHERE coach_membership_id = $1::uuid
         AND client_save_id = $2::uuid
         AND archived_at IS NULL`,
      coachMembershipId,
      clientSaveId,
    );
    return rows[0]?.id ?? null;
  }

  private async assertCurrentVersion(
    templateId: string,
    expected?: number,
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<void> {
    const rows = await client.$queryRawUnsafe<{ templateVersion: number }[]>(
      `SELECT template_version AS "templateVersion" FROM warmup_template WHERE id = $1::uuid`,
      templateId,
    );
    const current = rows[0]?.templateVersion;
    if (current == null) throw new NotFoundException('Warmup template not found');
    assertExpectedTemplateVersion(expected, current);
  }

  private async replaceItems(
    templateId: string,
    items: UpsertWarmupTemplateDto['items'],
    groups?: UpsertWarmupTemplateDto['groups'],
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    await client.$executeRawUnsafe(`DELETE FROM warmup_template_item WHERE template_id = $1::uuid`, templateId);
    await client.$executeRawUnsafe(`DELETE FROM warmup_template_group WHERE template_id = $1::uuid`, templateId);

    const groupIdMap = new Map<string, string>();
    for (const group of groups ?? []) {
      const realId = randomUUID();
      groupIdMap.set(group.id, realId);
      await client.$executeRawUnsafe(
        `INSERT INTO warmup_template_group (id, template_id, group_type, note, sort_order, updated_at)
         VALUES ($1::uuid, $2::uuid, $3, $4, $5, now())`,
        realId,
        templateId,
        group.groupType,
        group.note ?? null,
        group.sortOrder,
      );
    }

    for (const item of items) {
      const resolvedGroupId = item.groupId ? (groupIdMap.get(item.groupId) ?? null) : null;
      await client.$executeRawUnsafe(
        `INSERT INTO warmup_template_item (
          id,
          template_id,
          block_type,
          sort_order,
          display_name,
          exercise_library_id,
          cardio_method_library_id,
          plio_exercise_library_id,
          mobility_exercise_library_id,
          isometric_exercise_library_id,
          sport_library_id,
          group_id,
          sets_planned,
          reps_min,
          reps_max,
          rounds_planned,
          work_seconds,
          rest_seconds,
          target_rpe,
          target_rir,
          duration_minutes,
          notes,
          metadata_json,
          updated_at
        ) VALUES (
          $1::uuid,$2::uuid,$3,$4,$5,$6::uuid,$7::uuid,$8::uuid,$9::uuid,$10::uuid,$11::uuid,$12::uuid,
          $13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23::jsonb,now()
        )`,
        randomUUID(),
        templateId,
        item.blockType,
        item.sortOrder,
        item.displayName.trim(),
        item.exerciseLibraryId ?? null,
        item.cardioMethodLibraryId ?? null,
        item.plioExerciseLibraryId ?? null,
        item.mobilityExerciseLibraryId ?? null,
        item.isometricExerciseLibraryId ?? null,
        item.sportLibraryId ?? null,
        resolvedGroupId,
        item.setsPlanned ?? null,
        item.repsMin ?? null,
        item.repsMax ?? null,
        item.roundsPlanned ?? null,
        item.workSeconds ?? null,
        item.restSeconds ?? null,
        item.targetRpe ?? null,
        item.targetRir ?? null,
        item.durationMinutes ?? null,
        item.notes ?? null,
        item.metadataJson ? JSON.stringify(item.metadataJson) : null,
      );
    }
  }

  private async resolveCoachMembership(context: AuthContext) {
    const membership = await this.prisma.organizationMember.findFirst({
      where: {
        archivedAt: null,
        isActive: true,
        role: Role.COACH,
        user: { supabaseUid: context.subject },
      },
      select: { id: true, organizationId: true },
    });
    if (!membership) {
      throw new ForbiddenException('Coach membership not found');
    }
    return membership;
  }
}

function groupBy(rows: Array<Record<string, unknown>>, key: string): Map<string, Array<Record<string, unknown>>> {
  const map = new Map<string, Array<Record<string, unknown>>>();
  for (const row of rows) {
    const value = row[key];
    if (typeof value !== 'string') continue;
    const list = map.get(value) ?? [];
    list.push(row);
    map.set(value, list);
  }
  return map;
}

function stripTemplateId(row: Record<string, unknown>): Record<string, unknown> {
  const { templateId: _ignored, ...rest } = row;
  void _ignored;
  return rest;
}
