import { CHAT_PRESENCE_ONLINE_WINDOW_MS, describePeerPresence, resolvePeerPresence } from '../chat-presence';

describe('resolvePeerPresence', () => {
  const now = new Date('2026-12-09T10:00:00.000Z');

  it('returns online when showOnlineStatus is true and lastActiveAt is within 2 minutes', () => {
    const recent = new Date(now.getTime() - (CHAT_PRESENCE_ONLINE_WINDOW_MS - 1000));
    expect(resolvePeerPresence({ lastActiveAt: recent, showOnlineStatus: true }, now)).toEqual({
      lastActiveAt: recent.toISOString(),
      status: 'online',
    });
  });

  it('returns offline with lastActiveAt when outside the online window', () => {
    const older = new Date(now.getTime() - (CHAT_PRESENCE_ONLINE_WINDOW_MS + 1000));
    expect(resolvePeerPresence({ lastActiveAt: older, showOnlineStatus: true }, now)).toEqual({
      lastActiveAt: older.toISOString(),
      status: 'offline',
    });
  });

  it('redacts lastActiveAt and forces offline when showOnlineStatus is false', () => {
    expect(resolvePeerPresence({ lastActiveAt: now, showOnlineStatus: false }, now)).toEqual({
      lastActiveAt: null,
      status: 'offline',
    });
  });

  it('returns offline with null lastActiveAt when never active', () => {
    expect(resolvePeerPresence({ lastActiveAt: null, showOnlineStatus: true }, now)).toEqual({
      lastActiveAt: null,
      status: 'offline',
    });
  });
});

describe('describePeerPresence', () => {
  const now = new Date('2026-12-09T10:00:00.000Z');

  it('returns hidden when missing or offline without timestamp', () => {
    expect(describePeerPresence(null, now)).toEqual({ kind: 'hidden' });
    expect(describePeerPresence({ lastActiveAt: null, status: 'offline' }, now)).toEqual({ kind: 'hidden' });
    expect(describePeerPresence({ lastActiveAt: 'not-a-date', status: 'offline' }, now)).toEqual({ kind: 'hidden' });
  });

  it('returns online or relative lastSeen buckets for offline timestamps', () => {
    expect(describePeerPresence({ lastActiveAt: now.toISOString(), status: 'online' }, now)).toEqual({ kind: 'online' });
    expect(
      describePeerPresence({ lastActiveAt: new Date(now.getTime() - 30_000).toISOString(), status: 'offline' }, now),
    ).toEqual({ kind: 'lastSeenJustNow' });
    expect(
      describePeerPresence({ lastActiveAt: new Date(now.getTime() - 5 * 60_000).toISOString(), status: 'offline' }, now),
    ).toEqual({ count: 5, kind: 'lastSeenMinutes' });
    expect(
      describePeerPresence({ lastActiveAt: new Date(now.getTime() - 3 * 3_600_000).toISOString(), status: 'offline' }, now),
    ).toEqual({ count: 3, kind: 'lastSeenHours' });
    expect(
      describePeerPresence({ lastActiveAt: new Date(now.getTime() - 2 * 86_400_000).toISOString(), status: 'offline' }, now),
    ).toEqual({ count: 2, kind: 'lastSeenDays' });
  });
});
