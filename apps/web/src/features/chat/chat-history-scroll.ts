import { chatMessageDayKey, compareChatMessages } from '@trainerpro/shared';
type MessageOrder = { id: string; createdAt: string };
export type ChatAnchor = { id: string; offset: number } | null;
export type VisibleChatDay = { dayKey: string; createdAt: string; hideFloating: boolean };
export function newChatMessageIds(previous: MessageOrder[], messages: MessageOrder[]): string[] {
  const last = previous[previous.length - 1];
  if (!last) return [];
  const seen = new Set(previous.map((message) => message.id));
  return messages
    .filter((message) => !seen.has(message.id) && compareChatMessages(message, last) > 0)
    .map((message) => message.id);
}
export function captureChatAnchor(viewport: HTMLElement): ChatAnchor {
  const top = viewport.getBoundingClientRect().top;
  const first = [...viewport.querySelectorAll<HTMLElement>('[id^="chat-message-"]')].find(
    (element) => element.getBoundingClientRect().bottom > top,
  );
  return first ? { id: first.id, offset: first.getBoundingClientRect().top - top } : null;
}
export function restoreChatAnchor(viewport: HTMLElement, anchor: ChatAnchor): void {
  if (!anchor) return;
  const element = [...viewport.querySelectorAll<HTMLElement>('[id^="chat-message-"]')].find((item) => item.id === anchor.id);
  if (element)
    viewport.scrollTop += element.getBoundingClientRect().top - viewport.getBoundingClientRect().top - anchor.offset;
}
export function resolveVisibleChatDay(viewport: HTMLElement, createdAtById: Map<string, string>): VisibleChatDay | null {
  const viewportRect = viewport.getBoundingClientRect();
  const first = [...viewport.querySelectorAll<HTMLElement>('[id^="chat-message-"]')].find((element) => {
    const rect = element.getBoundingClientRect();
    return rect.bottom > viewportRect.top + 4 && rect.top < viewportRect.bottom;
  });
  if (!first) return null;
  const createdAt = createdAtById.get(first.id.replace(/^chat-message-/, ''));
  if (!createdAt) return null;
  const dayKey = chatMessageDayKey(createdAt);
  if (!dayKey) return null;
  const dayElement = [...viewport.querySelectorAll<HTMLElement>('[id^="chat-day-"]')].find(
    (element) => element.id === `chat-day-${dayKey}`,
  );
  const dayRect = dayElement?.getBoundingClientRect();
  const hideFloating = Boolean(dayRect && dayRect.bottom > viewportRect.top && dayRect.top <= viewportRect.top + 44);
  return { dayKey, createdAt, hideFloating };
}
