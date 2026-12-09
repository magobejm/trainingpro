import { describe, expect, it, vi } from 'vitest';
import { formatPresenceLabel } from './useChatPresence';

const t = (key: string, options?: Record<string, unknown>) =>
  options && typeof options.count === 'number' ? `${key}:${options.count}` : key;

describe('formatPresenceLabel (web)', () => {
  const now = new Date('2026-12-09T10:00:00.000Z');

  it('returns online when peer status is online', () => {
    expect(formatPresenceLabel({ lastActiveAt: now.toISOString(), status: 'online' }, t, now)).toEqual({
      isOnline: true,
      label: 'chat.presence.online',
    });
  });

  it('returns relative last-seen labels when offline with timestamp', () => {
    expect(
      formatPresenceLabel({ lastActiveAt: new Date(now.getTime() - 5 * 60_000).toISOString(), status: 'offline' }, t, now),
    ).toEqual({
      isOnline: false,
      label: 'chat.presence.lastSeenMinutes:5',
    });
    expect(
      formatPresenceLabel(
        { lastActiveAt: new Date(now.getTime() - 3 * 3_600_000).toISOString(), status: 'offline' },
        t,
        now,
      ),
    ).toEqual({
      isOnline: false,
      label: 'chat.presence.lastSeenHours:3',
    });
  });

  it('returns null when hidden, null, or network missing', () => {
    expect(formatPresenceLabel(null, t, now)).toBeNull();
    expect(formatPresenceLabel(undefined, t, now)).toBeNull();
    expect(formatPresenceLabel({ lastActiveAt: null, status: 'offline' }, t, now)).toBeNull();
    void vi;
  });
});
