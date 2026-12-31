import { chatMessageDayKey } from './chat-timestamps';
import type { ChatMessage } from './http/chat';

const NOTICE_PATTERNS = [
  /^RPE de la sesión registrado:/,
  /^He movido "/,
  /^He empezado "/,
  /^He actualizado mis medidas:/,
  /^He subido una foto de progreso \(/,
  /^💬 Comentario sobre el ejercicio:/,
  /^⚠️ Incidencia reportada:/,
];

export type ChatTimelineItem =
  | { createdAt: string; id: string; kind: 'message'; message: ChatMessage }
  | { createdAt: string; dayKey: string; id: string; kind: 'notices'; messages: ChatMessage[] };

export function isAppChatNotice(message: Pick<ChatMessage, 'callProposal' | 'text'>): boolean {
  if (message.callProposal && !message.text) return false;
  const text = message.text?.trim() ?? '';
  return NOTICE_PATTERNS.some((pattern) => pattern.test(text));
}

export function groupChatTimeline(messages: ChatMessage[]): ChatTimelineItem[] {
  const days: string[] = [];
  const conversation = new Map<string, ChatMessage[]>();
  const notices = new Map<string, ChatMessage[]>();
  for (const message of messages) {
    const dayKey = chatMessageDayKey(message.createdAt) || message.createdAt;
    if (!conversation.has(dayKey) && !notices.has(dayKey)) days.push(dayKey);
    const bucket = isAppChatNotice(message) ? notices : conversation;
    const list = bucket.get(dayKey) ?? [];
    list.push(message);
    bucket.set(dayKey, list);
  }
  return days.flatMap((dayKey) => dayItems(dayKey, conversation.get(dayKey) ?? [], notices.get(dayKey) ?? []));
}

function dayItems(dayKey: string, conversation: ChatMessage[], notices: ChatMessage[]): ChatTimelineItem[] {
  const items: ChatTimelineItem[] = conversation.map((message) => ({
    createdAt: message.createdAt,
    id: message.id,
    kind: 'message',
    message,
  }));
  const first = notices[0];
  if (!first) return items;
  items.push({
    createdAt: first.createdAt,
    dayKey,
    id: `notices-${dayKey}`,
    kind: 'notices',
    messages: notices,
  });
  return items;
}
