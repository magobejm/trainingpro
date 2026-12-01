import { z } from 'zod';

export class CreateSportDto {
  static schema = z.object({
    description: z.string().nullable().optional(),
    icon: z.string().trim().min(1).max(10),
    mediaUrl: z.string().max(500).nullable().optional(),
    name: z.string().trim().min(1).max(120),
    youtubeUrl: z.string().url().max(500).nullable().optional(),
  });

  description?: null | string;
  icon!: string;
  mediaUrl?: null | string;
  name!: string;
  youtubeUrl?: null | string;
}
