import { chatMessageDayKey, formatChatDayLabel, type ChatDayLabels } from '@trainerpro/shared';

type MessageIdentity = { id: string };
export function appendedMessageCount(previous: MessageIdentity[], current: MessageIdentity[]): number {
  const last = previous[previous.length - 1];
  if (!last) return 0;
  const lastIndex = current.findIndex((message) => message.id === last.id);
  if (lastIndex < 0) return 0;
  const known = new Set(previous.map((message) => message.id));
  return current.slice(lastIndex + 1).filter((message) => !known.has(message.id)).length;
}
export function shouldLoadHistory(offset: number, hasOlder: boolean, loading: boolean, error: unknown): boolean {
  return offset <= 120 && hasOlder && !loading && !error;
}
export function messageDay(value: string): string {
  return chatMessageDayKey(value);
}
export function messageDateLabel(value: string, locale: string, labels: ChatDayLabels | string, now = new Date()): string {
  const resolvedLabels: ChatDayLabels = typeof labels === 'string' ? { today: labels, yesterday: labels } : labels;
  return formatChatDayLabel(value, locale, resolvedLabels, now);
}

export function floatingDateForTopMessage(
  topId: string | undefined,
  messages: Array<{ id: string; createdAt: string }>,
): { dayKey: string; createdAt: string; isDayStart: boolean } | null {
  if (!topId || messages.length === 0) return null;
  const idx = messages.findIndex((message) => message.id === topId);
  const msg = idx >= 0 ? messages[idx] : undefined;
  if (!msg) return null;
  const dayKey = chatMessageDayKey(msg.createdAt);
  if (!dayKey) return null;
  const prev = idx > 0 ? messages[idx - 1] : undefined;
  const isDayStart = !prev || chatMessageDayKey(prev.createdAt) !== dayKey;
  return { dayKey, createdAt: msg.createdAt, isDayStart };
}

export function restoredAnchorOffset(offset: number, previousY: number, currentY: number): number {
  return Math.max(0, offset + currentY - previousY);
}

export function anchorHasSettled(stableFrames: number, elapsedMs: number): boolean {
  return elapsedMs >= 1500 || (elapsedMs >= 250 && stableFrames >= 8);
}
