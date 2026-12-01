import { z } from 'zod';

const MOBILITY_TYPES = ['completo', 'parcial', 'minimo', 'undefined'] as const;

export class CreateMobilityExerciseDto {
  static schema = z.object({
    description: z.string().nullable().optional(),
    mediaType: z.string().max(20).nullable().optional(),
    mediaUrl: z.string().max(500).nullable().optional(),
    mobilityType: z.enum(MOBILITY_TYPES).nullable().optional(),
    name: z.string().trim().min(1).max(120),
    youtubeUrl: z.string().url().max(500).nullable().optional(),
  });

  description?: null | string;
  mediaType?: null | string;
  mediaUrl?: null | string;
  mobilityType?: null | string;
  name!: string;
  youtubeUrl?: null | string;
}
