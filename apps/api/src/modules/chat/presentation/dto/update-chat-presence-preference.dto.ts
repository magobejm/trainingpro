import { z } from 'zod';

export class UpdateChatPresencePreferenceDto {
  static schema = z.object({
    showOnlineStatus: z.boolean(),
  });

  showOnlineStatus!: boolean;
}
