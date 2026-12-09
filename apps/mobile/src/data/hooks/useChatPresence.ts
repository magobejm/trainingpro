import { useEffect, useRef } from 'react';
import { AppState, Platform, type AppStateStatus } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@trainerpro/ui';
import { useTranslation } from 'react-i18next';
import {
  CHAT_PRESENCE_HEARTBEAT_MS,
  CHAT_PRESENCE_MIN_GAP_MS,
  describePeerPresence,
  type ChatPeerPresence,
  type ChatPresencePreference,
} from '@trainerpro/shared';
import { createApiClient } from '../api-client';
import { useAuth } from './use-api-auth';

export type ChatPresenceDisplayModel = {
  isOnline: boolean;
  label: string;
};

export function isPresenceForeground(platformOs: string, appState: AppStateStatus, visibilityState?: string): boolean {
  if (platformOs === 'web') {
    return !visibilityState || visibilityState === 'visible';
  }
  return appState === 'active';
}

export function usePresenceHeartbeat(): void {
  const auth = useAuth();
  const token = auth?.accessToken ?? '';
  const role = auth?.activeRole;
  const lastSentAtRef = useRef(0);

  useEffect(() => {
    if (!token || (role !== 'coach' && role !== 'client')) {
      return;
    }
    const ping = () => {
      const visibility = typeof document !== 'undefined' ? document.visibilityState : undefined;
      if (!isPresenceForeground(Platform.OS, AppState.currentState, visibility)) {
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
    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        ping();
      }
    });
    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        ping();
      }
    };
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    return () => {
      clearInterval(timer);
      appSub.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
    };
  }, [role, token]);
}

export function useChatPresencePreferenceQuery() {
  const auth = useAuth();
  const role = auth?.activeRole;
  return useQuery({
    enabled: Boolean(auth) && (role === 'coach' || role === 'client'),
    queryFn: () => createApiClient(auth!).get<ChatPresencePreference>('/chat/presence/preference'),
    queryKey: ['chat-presence-preference', role],
  });
}

export function useSetChatPresencePreferenceMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation();
  return useMutation({
    networkMode: 'always',
    retry: false,
    mutationFn: (showOnlineStatus: boolean) => {
      if (!auth) {
        throw new Error('Missing authenticated context');
      }
      return createApiClient(auth).patch<ChatPresencePreference>('/chat/presence/preference', { showOnlineStatus });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['chat-presence-preference', auth?.activeRole], updated);
      void queryClient.invalidateQueries({ queryKey: ['chat-presence-preference', auth?.activeRole] });
      toast.success(t('coachWorkspace.saved', { defaultValue: 'Guardado' }));
    },
    onError: (error: Error) => toast.error(error.message),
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
