import { z } from 'zod';

const ISOMETRIC_TYPES = ['total', 'maxima', 'undefined'] as const;

export class CreateIsometricExerciseDto {
  static schema = z.object({
    description: z.string().nullable().optional(),
    equipment: z.string().max(120).nullable().optional(),
    isometricType: z.enum(ISOMETRIC_TYPES).nullable().optional(),
    mediaType: z.string().max(20).nullable().optional(),
    mediaUrl: z.string().max(500).nullable().optional(),
    name: z.string().trim().min(1).max(120),
    notes: z.string().nullable().optional(),
    youtubeUrl: z.string().url().max(500).nullable().optional(),
  });

  description?: null | string;
  equipment?: null | string;
  isometricType?: null | string;
  mediaType?: null | string;
  mediaUrl?: null | string;
  name!: string;
  notes?: null | string;
  youtubeUrl?: null | string;
}
