import { describe, expect, it } from 'vitest';
import { captureChatAnchor, newChatMessageIds, resolveVisibleChatDay, restoreChatAnchor } from './chat-history-scroll';

const msg = (id: string, createdAt: string) => ({ id, createdAt });
const rectNode = (id: string, top: number, bottom: number) => ({
  id,
  getBoundingClientRect: () => ({ top, bottom }),
});

it('does not count prepended history as unread', () => {
  expect(
    newChatMessageIds(
      [msg('2', '2026-10-15T10:00:00Z')],
      [msg('1', '2026-10-14T10:00:00Z'), msg('2', '2026-10-15T10:00:00Z'), msg('3', '2026-10-15T11:00:00Z')],
    ),
  ).toEqual(['3']);
});

it('restores the first visible message after a prepend and simultaneous append', () => {
  let top = 80;
  const child = { id: 'chat-message-2', getBoundingClientRect: () => ({ top, bottom: top + 40 }) };
  const viewport = {
    scrollTop: 30,
    getBoundingClientRect: () => ({ top: 100 }),
    querySelectorAll: () => [child],
  } as unknown as HTMLElement;
  const anchor = captureChatAnchor(viewport);
  top += 500;
  restoreChatAnchor(viewport, anchor);
  expect(viewport.scrollTop).toBe(530);
});

describe('resolveVisibleChatDay', () => {
  const dayOne = '2026-10-14T10:00:00.000Z';
  const dayTwo = '2026-10-15T12:00:00.000Z';
  const createdAtById = new Map([
    ['1', dayOne],
    ['2', dayTwo],
  ]);

  function mockViewport(
    messages: ReturnType<typeof rectNode>[],
    days: ReturnType<typeof rectNode>[],
    bounds = { top: 100, bottom: 520 },
  ): HTMLElement {
    return {
      getBoundingClientRect: () => bounds,
      querySelectorAll: (selector: string) => (selector === '[id^="chat-day-"]' ? days : messages),
    } as unknown as HTMLElement;
  }

  it('resolves the top visible message day when inline separator is scrolled above', () => {
    const viewport = mockViewport(
      [rectNode('chat-message-1', 40, 102), rectNode('chat-message-2', 110, 180)],
      [rectNode('chat-day-2026-10-15', 70, 95)],
    );
    expect(resolveVisibleChatDay(viewport, createdAtById)).toEqual({
      dayKey: '2026-10-15',
      createdAt: dayTwo,
      hideFloating: false,
    });
    const atTopEdge = mockViewport([rectNode('chat-message-2', 108, 180)], [rectNode('chat-day-2026-10-15', 72, 100)]);
    expect(resolveVisibleChatDay(atTopEdge, createdAtById)).toEqual({
      dayKey: '2026-10-15',
      createdAt: dayTwo,
      hideFloating: false,
    });
  });

  it('hides floating header when inline day separator is visible anywhere in the viewport', () => {
    const nearTop = mockViewport([rectNode('chat-message-2', 148, 220)], [rectNode('chat-day-2026-10-15', 112, 140)]);
    expect(resolveVisibleChatDay(nearTop, createdAtById)).toEqual({
      dayKey: '2026-10-15',
      createdAt: dayTwo,
      hideFloating: true,
    });

    const belowHistoryHeader = mockViewport(
      [rectNode('chat-message-2', 215, 285)],
      [rectNode('chat-day-2026-10-15', 179, 207)],
    );
    expect(resolveVisibleChatDay(belowHistoryHeader, createdAtById)).toEqual({
      dayKey: '2026-10-15',
      createdAt: dayTwo,
      hideFloating: true,
    });
  });

  it('returns null when viewport is empty or has no visible mapped messages', () => {
    expect(resolveVisibleChatDay(mockViewport([], []), createdAtById)).toBeNull();
    expect(resolveVisibleChatDay(mockViewport([rectNode('chat-message-1', 530, 580)], []), createdAtById)).toBeNull();
    expect(resolveVisibleChatDay(mockViewport([rectNode('chat-message-unknown', 120, 180)], []), createdAtById)).toBeNull();
  });
});
