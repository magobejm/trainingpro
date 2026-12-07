export type ChatDayLabels = {
  today: string;
  yesterday: string;
};

const MS_PER_DAY = 86_400_000;

function parseValidDate(value: string): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function localUtcDayTimestamp(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Returns the local calendar day key (`YYYY-MM-DD`) for an ISO timestamp, or `''` when invalid.
 */
export function chatMessageDayKey(value: string): string {
  const date = parseValidDate(value);
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a chat day separator label relative to `now` using calendar days so DST transitions do not shift labels.
 */
export function formatChatDayLabel(value: string, locale: string, labels: ChatDayLabels, now = new Date()): string {
  const msg = parseValidDate(value);
  if (!msg || Number.isNaN(now.getTime())) return '';

  const diffDays = (localUtcDayTimestamp(now) - localUtcDayTimestamp(msg)) / MS_PER_DAY;
  if (diffDays === 0) return labels.today;
  if (diffDays === 1) return labels.yesterday;

  if (diffDays >= 2 && diffDays <= 6) {
    const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(msg);
    if (!weekday) return '';
    return weekday.charAt(0).toLocaleUpperCase(locale) + weekday.slice(1);
  }

  const options: Intl.DateTimeFormatOptions =
    msg.getFullYear() === now.getFullYear()
      ? { day: 'numeric', month: 'long' }
      : { day: 'numeric', month: 'long', year: 'numeric' };

  return new Intl.DateTimeFormat(locale, options).format(msg);
}

/**
 * Formats a chat message timestamp as local 24-hour `HH:mm`, or `''` when invalid.
 */
export function formatChatMessageTime(value: string, locale: string): string {
  const msg = parseValidDate(value);
  if (!msg) return '';
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(msg);
}
