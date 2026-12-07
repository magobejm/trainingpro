import {
  appendedMessageCount,
  shouldLoadHistory,
  messageDateLabel,
  messageDay,
  floatingDateForTopMessage,
  restoredAnchorOffset,
  anchorHasSettled,
} from '../chat-history-list-state';

const localIso = (year: number, month: number, day: number, hour = 12, minute = 0) =>
  new Date(year, month - 1, day, hour, minute, 0, 0).toISOString();

const messages = (ids: string[]) => ids.map((id) => ({ id, createdAt: '2026-10-15T12:00:00Z' }));
const esLabels = { today: 'Hoy', yesterday: 'Ayer' };
const enLabels = { today: 'Today', yesterday: 'Yesterday' };

describe('mobile chat reading state', () => {
  it('counts arrivals at the end without treating older pages as new', () => {
    expect(appendedMessageCount(messages(['b', 'c']), messages(['a', 'b', 'c', 'd', 'e']))).toBe(2);
    expect(appendedMessageCount(messages(['b', 'c']), messages(['a', 'b', 'c']))).toBe(0);
    expect(appendedMessageCount([], messages(['a']))).toBe(0);
  });
  it('does not load automatically after a history error or while already loading', () => {
    expect(shouldLoadHistory(120, true, false, null)).toBe(true);
    expect(shouldLoadHistory(121, true, false, null)).toBe(false);
    expect(shouldLoadHistory(0, true, true, null)).toBe(false);
    expect(shouldLoadHistory(0, true, false, new Error('offline'))).toBe(false);
    expect(shouldLoadHistory(0, false, false, null)).toBe(false);
  });
  it('adjusts by the visible anchor movement, excluding concurrent appended content', () => {
    expect(restoredAnchorOffset(80, 120, 820)).toBe(780);
    expect(restoredAnchorOffset(780, 120, 120)).toBe(780);
  });
  it('keeps compensating while virtualizer batches are still settling', () => {
    expect(anchorHasSettled(8, 100)).toBe(false);
    expect(anchorHasSettled(2, 300)).toBe(false);
    expect(anchorHasSettled(8, 300)).toBe(true);
    expect(anchorHasSettled(0, 1500)).toBe(true);
  });
  it('formats Hoy/Today, Ayer/Yesterday, 2..6 day weekdays, same-year and different-year dates', () => {
    // Thursday, Oct 15, 2026 local
    const now = new Date(2026, 9, 15, 15, 0, 0, 0);
    expect(messageDateLabel(localIso(2026, 10, 15, 12, 0), 'es-ES', esLabels, now)).toBe('Hoy');
    expect(messageDateLabel(localIso(2026, 10, 15, 12, 0), 'en-US', enLabels, now)).toBe('Today');
    expect(messageDateLabel(localIso(2026, 10, 15, 12, 0), 'en', 'Today', now)).toBe('Today');
    expect(messageDateLabel(localIso(2026, 10, 14, 23, 0), 'es-ES', esLabels, now)).toBe('Ayer');
    expect(messageDateLabel(localIso(2026, 10, 14, 0, 30), 'en-US', enLabels, now)).toBe('Yesterday');

    // 2..6 days ago -> capitalized weekday
    expect(messageDateLabel(localIso(2026, 10, 13, 12, 0), 'es-ES', esLabels, now)).toBe('Martes');
    expect(messageDateLabel(localIso(2026, 10, 10, 12, 0), 'es-ES', esLabels, now)).toBe('Sábado');
    expect(messageDateLabel(localIso(2026, 10, 9, 12, 0), 'en-US', enLabels, now)).toBe('Friday');

    // >= 7 days in same year -> no year
    const sameYearEs = messageDateLabel(localIso(2026, 9, 10, 12, 0), 'es-ES', esLabels, now);
    expect(sameYearEs.toLowerCase()).toContain('septiembre');
    expect(sameYearEs).not.toContain('2026');
    const sameYearEn = messageDateLabel(localIso(2026, 9, 10, 12, 0), 'en-US', enLabels, now);
    expect(sameYearEn).toContain('September');
    expect(sameYearEn).not.toContain('2026');

    // Different year -> includes year
    const prevYearEs = messageDateLabel(localIso(2025, 11, 24, 12, 0), 'es-ES', esLabels, now);
    expect(prevYearEs.toLowerCase()).toContain('noviembre');
    expect(prevYearEs).toContain('2025');
    const prevYearEn = messageDateLabel(localIso(2025, 11, 24, 12, 0), 'en-US', enLabels, now);
    expect(prevYearEn).toContain('November');
    expect(prevYearEn).toContain('2025');
  });

  it('resolves floatingDateForTopMessage dayKey and isDayStart', () => {
    const m1 = { id: 'm1', createdAt: localIso(2026, 10, 14, 9, 0) };
    const m2 = { id: 'm2', createdAt: localIso(2026, 10, 14, 18, 0) };
    const m3 = { id: 'm3', createdAt: localIso(2026, 10, 15, 8, 0) };
    const m4 = { id: 'm4', createdAt: localIso(2026, 10, 15, 9, 0) };
    const items = [m1, m2, m3, m4];
    expect(floatingDateForTopMessage(undefined, items)).toBeNull();
    expect(floatingDateForTopMessage('m1', [])).toBeNull();
    expect(floatingDateForTopMessage('missing', items)).toBeNull();
    expect(floatingDateForTopMessage('m1', items)).toEqual({
      dayKey: messageDay(m1.createdAt),
      createdAt: m1.createdAt,
      isDayStart: true,
    });
    expect(floatingDateForTopMessage('m2', items)).toEqual({
      dayKey: messageDay(m2.createdAt),
      createdAt: m2.createdAt,
      isDayStart: false,
    });
    expect(floatingDateForTopMessage('m3', items)).toEqual({
      dayKey: messageDay(m3.createdAt),
      createdAt: m3.createdAt,
      isDayStart: true,
    });
    expect(floatingDateForTopMessage('m4', items)).toEqual({
      dayKey: messageDay(m4.createdAt),
      createdAt: m4.createdAt,
      isDayStart: false,
    });
  });
});
