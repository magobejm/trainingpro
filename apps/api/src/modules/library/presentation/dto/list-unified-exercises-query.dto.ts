import { z } from 'zod';
import { pageFieldsSchema } from '../../../../common/pagination/page-query';
import { postgresUuidString } from '../../../../common/zod/postgres-uuid.schema';

const text = z.string().trim().max(500).optional();

export class ListUnifiedExercisesQueryDto {
  static schema = z.object({
    baseCategory: text,
    cardioTypeIds: text,
    cursor: pageFieldsSchema.cursor,
    equipmentIds: text,
    id: postgresUuidString.optional(),
    ids: z
      .string()
      .trim()
      .max(1500)
      .refine((value) => value.split(',').every((part) => postgresUuidString.safeParse(part.trim()).success), {
        message: 'ids must be a comma separated list of UUIDs',
      })
      .optional(),
    isometricTypeIds: text,
    limit: pageFieldsSchema.limit,
    mobilityTypeIds: text,
    muscleGroupIds: text,
    plioTypeIds: text,
    search: z.string().trim().max(120).optional(),
    sportTypeIds: text,
  });

  baseCategory?: string;
  cardioTypeIds?: string;
  cursor?: string;
  equipmentIds?: string;
  id?: string;
  ids?: string;
  isometricTypeIds?: string;
  limit?: number;
  mobilityTypeIds?: string;
  muscleGroupIds?: string;
  plioTypeIds?: string;
  search?: string;
  sportTypeIds?: string;
}
