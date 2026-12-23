import { z } from 'zod';

const namePart = z.string().trim().max(80).optional();

export class CreateCoachDto {
  static schema = z.object({
    email: z.string().email(),
    firstName: namePart,
    lastName: namePart,
  });

  email!: string;
  firstName?: string;
  lastName?: string;
}
