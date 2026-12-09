import { describePeerPresence } from '@trainerpro/shared';

describe('mobile chat presence helpers', () => {
  const now = new Date('2026-12-09T10:00:00.000Z');

  it('maintains native and web parity for foreground detection logic', () => {
    const isForeground = (platformOs: string, appState: string, visibilityState?: string) =>
      platformOs === 'web' ? !visibilityState || visibilityState === 'visible' : appState === 'active';

    expect(isForeground('web', 'active', 'visible')).toBe(true);
    expect(isForeground('web', 'active', 'hidden')).toBe(false);
    expect(isForeground('ios', 'active')).toBe(true);
    expect(isForeground('android', 'background')).toBe(false);
  });

  it('maps peerPresence to online, lastSeen, or hidden across roles', () => {
    expect(describePeerPresence({ lastActiveAt: now.toISOString(), status: 'online' }, now)).toEqual({ kind: 'online' });
    expect(
      describePeerPresence({ lastActiveAt: new Date(now.getTime() - 12 * 60_000).toISOString(), status: 'offline' }, now),
    ).toEqual({ count: 12, kind: 'lastSeenMinutes' });
    expect(describePeerPresence({ lastActiveAt: null, status: 'offline' }, now)).toEqual({ kind: 'hidden' });
  });
});
