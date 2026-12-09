export const CHAT_PRESENCE_ONLINE_WINDOW_MS = 120_000;
export const CHAT_PRESENCE_HEARTBEAT_MS = 60_000;
export const CHAT_PRESENCE_POLL_MS = 30_000;
export const CHAT_PRESENCE_MIN_GAP_MS = 15_000;

export type ChatPresenceStatus = 'online' | 'offline';

export type ChatPeerPresence = {
  lastActiveAt: string | null;
  status: ChatPresenceStatus;
};

export type ChatPresencePreference = {
  showOnlineStatus: boolean;
};

export type ChatPresenceDisplay =
  | { kind: 'hidden' }
  | { kind: 'online' }
  | { kind: 'lastSeenJustNow' }
  | { count: number; kind: 'lastSeenMinutes' }
  | { count: number; kind: 'lastSeenHours' }
  | { count: number; kind: 'lastSeenDays' };

export function resolvePeerPresence(
  input: { lastActiveAt: Date | null; showOnlineStatus: boolean },
  now = new Date(),
): ChatPeerPresence {
  if (!input.showOnlineStatus || !input.lastActiveAt) {
    return { lastActiveAt: null, status: 'offline' };
  }
  const elapsedMs = now.getTime() - input.lastActiveAt.getTime();
  return {
    lastActiveAt: input.lastActiveAt.toISOString(),
    status: elapsedMs <= CHAT_PRESENCE_ONLINE_WINDOW_MS ? 'online' : 'offline',
  };
}

export function describePeerPresence(presence: ChatPeerPresence | null | undefined, now = new Date()): ChatPresenceDisplay {
  if (!presence) {
    return { kind: 'hidden' };
  }
  if (presence.status === 'online') {
    return { kind: 'online' };
  }
  if (!presence.lastActiveAt) {
    return { kind: 'hidden' };
  }
  const lastActiveMs = Date.parse(presence.lastActiveAt);
  if (!Number.isFinite(lastActiveMs)) {
    return { kind: 'hidden' };
  }
  const diffSec = Math.max(0, Math.floor((now.getTime() - lastActiveMs) / 1000));
  if (diffSec < 60) {
    return { kind: 'lastSeenJustNow' };
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return { count: diffMin, kind: 'lastSeenMinutes' };
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return { count: diffHours, kind: 'lastSeenHours' };
  }
  return { count: Math.floor(diffHours / 24), kind: 'lastSeenDays' };
}
