import { formatChatMessageTime, formatDate } from '@trainerpro/shared';

export type ChatInboxItem = {
  avatarUrl: null | string;
  clientId: string;
  email: string;
  lastMessageAt: null | string;
  lastMessagePreview: null | string;
  name: string;
  unread: boolean;
};

export type ChatInboxRow = {
  avatarUrl: null | string;
  clientId: string;
  distinction: string;
  lastMessage: string;
  name: string;
  timeLabel: string;
  unread: boolean;
  unreadLabel: string;
};

const ATTACHMENT_LABEL: Record<string, string> = {
  AUDIO: 'coach.chat.attachments.kind.audio',
  IMAGE: 'coach.chat.attachments.kind.image',
  PDF: 'coach.chat.attachments.kind.pdf',
  VIDEO: 'coach.chat.attachments.kind.video',
};

export function chatInboxRows(
  items: ChatInboxItem[],
  t: (key: string) => string,
  locale: string,
  now = new Date(),
): ChatInboxRow[] {
  const sharedNames = sharedNameKeys(items);
  return items.map((item) => ({
    avatarUrl: item.avatarUrl,
    clientId: item.clientId,
    distinction: sharedNames.has(nameKey(item.name)) ? item.email : '',
    lastMessage: previewLabel(item.lastMessagePreview, t),
    name: item.name,
    timeLabel: item.lastMessageAt ? formatChatInboxTime(item.lastMessageAt, locale, now) : '',
    unread: item.unread,
    unreadLabel: t('coach.chat.unread'),
  }));
}

function sharedNameKeys(items: ChatInboxItem[]): Set<string> {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = nameKey(item.name);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return new Set([...counts.entries()].filter(([, count]) => count > 1).map(([key]) => key));
}

function nameKey(name: string): string {
  return name.trim().toLocaleLowerCase();
}

export function formatChatInboxTime(value: string, locale: string, now = new Date()): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  if (sameLocalDay(date, now)) return formatChatMessageTime(value, locale);
  return formatDate(value, locale);
}

function previewLabel(preview: null | string, t: (key: string) => string): string {
  if (!preview) return t('coach.chat.noMessages');
  const attachmentKey = ATTACHMENT_LABEL[preview];
  return attachmentKey ? t(attachmentKey) : preview;
}

function sameLocalDay(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth() && left.getDate() === right.getDate()
  );
}
