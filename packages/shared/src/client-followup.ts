import { z } from 'zod';

export const followupDateSchema = z.iso.date();
export const createClientFollowupSchema = z.object({
  id: z.string().uuid(),
  dueDate: followupDateSchema,
  note: z.string().trim().min(1).max(500),
});
export type CreateClientFollowup = z.infer<typeof createClientFollowupSchema>;
export type ClientFollowup = CreateClientFollowup & { clientId: string; completedAt: string | null };
export type DueClientFollowup = ClientFollowup & { name: string };

export function followupLocalDay(now = new Date()): string {
  const shifted = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return shifted.toISOString().slice(0, 10);
}
