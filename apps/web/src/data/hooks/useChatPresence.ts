import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CHAT_PRESENCE_HEARTBEAT_MS,
  CHAT_PRESENCE_MIN_GAP_MS,
  describePeerPresence,
  type ChatPeerPresence,
  type ChatPresencePreference,
} from '@trainerpro/shared';
import { createApiClient } from '../api-client';
import { useAuth } from './use-api-auth';
import { useFeedbackMutation } from './useFeedbackMutation';

export type ChatPresenceDisplayModel = {
  isOnline: boolean;
  label: string;
};

export function usePresenceHeartbeat(): void {
  const auth = useAuth();
  const token = auth?.accessToken ?? '';
  const role = auth?.activeRole ?? '';
  const lastSentAtRef = useRef(0);

  useEffect(() => {
    if (!token || role !== 'coach') {
      return;
    }
    const ping = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      const now = Date.now();
      if (now - lastSentAtRef.current < CHAT_PRESENCE_MIN_GAP_MS) {
        return;
      }
      lastSentAtRef.current = now;
      void createApiClient({ accessToken: token, activeRole: role })
        .post('/chat/presence', {})
        .catch(() => undefined);
    };
    ping();
    const timer = setInterval(ping, CHAT_PRESENCE_HEARTBEAT_MS);
    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        ping();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    return () => {
      clearInterval(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
    };
  }, [role, token]);
}

export function useChatPresencePreferenceQuery() {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth) && auth?.activeRole === 'coach',
    queryFn: () => createApiClient(auth!).get<ChatPresencePreference>('/chat/presence/preference'),
    queryKey: ['chat-presence-preference', auth?.activeRole],
  });
}

export function useSetChatPresencePreferenceMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  return useFeedbackMutation({
    mutationFn: (showOnlineStatus: boolean) => {
      if (!auth) {
        throw new Error('Missing authenticated context');
      }
      return createApiClient(auth).patch<ChatPresencePreference>('/chat/presence/preference', { showOnlineStatus });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['chat-presence-preference', auth?.activeRole], updated);
      void queryClient.invalidateQueries({ queryKey: ['chat-presence-preference', auth?.activeRole] });
    },
  });
}

export function formatPresenceLabel(
  presence: ChatPeerPresence | null | undefined,
  t: (key: string, options?: Record<string, unknown>) => string,
  now = new Date(),
): ChatPresenceDisplayModel | null {
  const display = describePeerPresence(presence, now);
  if (display.kind === 'hidden') {
    return null;
  }
  if (display.kind === 'online') {
    return { isOnline: true, label: t('chat.presence.online') };
  }
  if (display.kind === 'lastSeenJustNow') {
    return { isOnline: false, label: t('chat.presence.lastSeenJustNow') };
  }
  if (display.kind === 'lastSeenMinutes') {
    return { isOnline: false, label: t('chat.presence.lastSeenMinutes', { count: display.count }) };
  }
  if (display.kind === 'lastSeenHours') {
    return { isOnline: false, label: t('chat.presence.lastSeenHours', { count: display.count }) };
  }
  return { isOnline: false, label: t('chat.presence.lastSeenDays', { count: display.count }) };
}
