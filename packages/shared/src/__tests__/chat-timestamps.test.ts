import { chatMessageDayKey, formatChatDayLabel, formatChatMessageTime } from '../chat-timestamps';

const localIso = (year: number, month: number, day: number, hour = 12, minute = 0) =>
  new Date(year, month - 1, day, hour, minute, 0, 0).toISOString();

const esLabels = { today: 'Hoy', yesterday: 'Ayer' };
const enLabels = { today: 'Today', yesterday: 'Yesterday' };

describe('chatMessageDayKey', () => {
  test('formats valid timestamps as local YYYY-MM-DD with zero-padded month and day', () => {
    expect(chatMessageDayKey(localIso(2026, 1, 5, 0, 5))).toBe('2026-01-05');
    expect(chatMessageDayKey(localIso(2026, 11, 23, 23, 59))).toBe('2026-11-23');
  });

  test('returns empty string for invalid timestamps', () => {
    expect(chatMessageDayKey('')).toBe('');
    expect(chatMessageDayKey('not-a-date')).toBe('');
  });
});

describe('formatChatDayLabel', () => {
  // Wednesday, July 15, 2026 at 09:00 local time
  const now = new Date(2026, 6, 15, 9, 0, 0, 0);

  test('returns today and yesterday labels for 0 and 1 calendar days difference', () => {
    expect(formatChatDayLabel(localIso(2026, 7, 15, 0, 1), 'es-ES', esLabels, now)).toBe('Hoy');
    expect(formatChatDayLabel(localIso(2026, 7, 15, 23, 59), 'en-US', enLabels, now)).toBe('Today');
    expect(formatChatDayLabel(localIso(2026, 7, 14, 23, 59), 'es-ES', esLabels, now)).toBe('Ayer');
    expect(formatChatDayLabel(localIso(2026, 7, 14, 0, 1), 'en-US', enLabels, now)).toBe('Yesterday');
  });

  test('returns capitalized localized weekday names for 2 to 6 days ago', () => {
    expect(formatChatDayLabel(localIso(2026, 7, 13, 22, 0), 'es-ES', esLabels, now)).toBe('Lunes');
    expect(formatChatDayLabel(localIso(2026, 7, 13, 22, 0), 'en-US', enLabels, now)).toBe('Monday');
    expect(formatChatDayLabel(localIso(2026, 7, 11, 15, 30), 'es-ES', esLabels, now)).toBe('Sábado');
    expect(formatChatDayLabel(localIso(2026, 7, 11, 15, 30), 'en-US', enLabels, now)).toBe('Saturday');
    expect(formatChatDayLabel(localIso(2026, 7, 9, 0, 5), 'es-ES', esLabels, now)).toBe('Jueves');
    expect(formatChatDayLabel(localIso(2026, 7, 9, 0, 5), 'en-US', enLabels, now)).toBe('Thursday');
  });

  test('formats dates 7 or more days ago in the same local year without the year', () => {
    const esLabel = formatChatDayLabel(localIso(2026, 7, 8, 12, 0), 'es-ES', esLabels, now);
    expect(esLabel).toContain('8');
    expect(esLabel.toLowerCase()).toContain('julio');
    expect(esLabel).not.toContain('2026');

    const enLabel = formatChatDayLabel(localIso(2026, 7, 8, 12, 0), 'en-US', enLabels, now);
    expect(enLabel).toContain('8');
    expect(enLabel).toContain('July');
    expect(enLabel).not.toContain('2026');
  });

  test('formats dates in a previous local year with day, month, and year', () => {
    const esLabel = formatChatDayLabel(localIso(2025, 12, 20, 18, 0), 'es-ES', esLabels, now);
    expect(esLabel).toContain('20');
    expect(esLabel.toLowerCase()).toContain('diciembre');
    expect(esLabel).toContain('2025');

    const enLabel = formatChatDayLabel(localIso(2025, 12, 20, 18, 0), 'en-US', enLabels, now);
    expect(enLabel).toContain('20');
    expect(enLabel).toContain('December');
    expect(enLabel).toContain('2025');
  });

  test('returns empty string for invalid value or invalid now date', () => {
    expect(formatChatDayLabel('', 'es-ES', esLabels, now)).toBe('');
    expect(formatChatDayLabel('invalid', 'en-US', enLabels, now)).toBe('');
    expect(formatChatDayLabel(localIso(2026, 7, 15, 12, 0), 'en-US', enLabels, new Date('invalid'))).toBe('');
  });
});

describe('formatChatMessageTime', () => {
  test('formats local time in 24-hour HH:mm', () => {
    expect(formatChatMessageTime(localIso(2026, 7, 15, 0, 5), 'es-ES')).toBe('00:05');
    expect(formatChatMessageTime(localIso(2026, 7, 15, 0, 5), 'en-US')).toBe('00:05');
    expect(formatChatMessageTime(localIso(2026, 7, 15, 14, 35), 'es-ES')).toBe('14:35');
    expect(formatChatMessageTime(localIso(2026, 7, 15, 14, 35), 'en-US')).toBe('14:35');
  });

  test('returns empty string for invalid timestamps', () => {
    expect(formatChatMessageTime('', 'es-ES')).toBe('');
    expect(formatChatMessageTime('not-a-date', 'en-US')).toBe('');
  });
});
