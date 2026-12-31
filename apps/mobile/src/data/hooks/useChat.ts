import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CHAT_PRESENCE_POLL_MS, type ChatCallProposal, type ChatMessage, type ChatPeerPresence } from '@trainerpro/shared';
import { useToast } from '@trainerpro/ui';
import { useTranslation } from 'react-i18next';
import { createApiClient } from '../api-client';
import { useAuthStore } from '../../store/auth.store';

export type { ChatCallProposal, ChatMessage };

type UploadPolicy = {
  kind: 'AUDIO' | 'IMAGE' | 'PDF' | 'VIDEO';
  maxSizeBytes: number;
  path: string;
};

type SendChatInput = {
  attachments?: Array<{
    fileName: string;
    kind: 'AUDIO' | 'IMAGE' | 'PDF' | 'VIDEO';
    mimeType: string;
    sizeBytes: number;
    storagePath: string;
  }>;
  text?: string;
  threadId: string;
};

export const CHAT_THREAD_STALE_MS = 60_000;

export type ChatThreadResponse = {
  coachPresence?: ChatPeerPresence;
  id: string;
  peerName?: null | string;
  peerPresence?: ChatPeerPresence;
};

export type ChatAuth = {
  accessToken: string;
  activeRole: 'admin' | 'coach' | 'client';
  userId: string | null;
};

export function chatThreadQueryOptions(auth: ChatAuth | null, clientId?: string) {
  const path = clientId ? `/chat/thread?clientId=${encodeURIComponent(clientId)}` : '/chat/thread';
  const enabled = Boolean(auth) && (auth?.activeRole !== 'coach' || Boolean(clientId));
  return {
    enabled,
    queryFn: () => {
      if (!auth) throw new Error('Missing authenticated context');
      return createApiClient(auth).get<ChatThreadResponse>(path);
    },
    queryKey: ['chat-thread', auth?.activeRole, auth?.userId, clientId ?? 'self'] as const,
    staleTime: CHAT_THREAD_STALE_MS,
  };
}

export function useClientThreadQuery() {
  return useThreadQuery();
}

export function useThreadQuery(clientId?: string, options: { polling?: boolean } = {}) {
  const polling = options.polling ?? true;
  const auth = useAuth();
  const base = chatThreadQueryOptions(auth, clientId);
  return useQuery({
    ...base,
    refetchInterval: base.enabled && polling ? CHAT_PRESENCE_POLL_MS : false,
    refetchIntervalInBackground: false,
  });
}

export { useChatHistoryQuery as useChatMessagesQuery } from './useChatHistoryQuery';

export function useSendChatMessageMutation(threadId: string) {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation();
  return useMutation({
    networkMode: 'always',
    retry: false,
    mutationFn: (input: Omit<SendChatInput, 'threadId'>) => {
      if (!auth) {
        throw new Error('Missing authenticated context');
      }
      return createApiClient(auth).post('/chat/messages', { ...input, threadId });
    },
    onSuccess: () => {
      const queryKey = ['chat-messages', auth?.activeRole, threadId];
      void queryClient.invalidateQueries({ queryKey });
      toast.success(t('coachWorkspace.saved', { defaultValue: 'Guardado' }));
    },
    onError: (error: Error) => toast.error(error.message),
  });
}

function refreshChat(queryClient: ReturnType<typeof useQueryClient>, auth: ReturnType<typeof useAuth>) {
  void queryClient.invalidateQueries({ queryKey: ['chat-messages', auth?.activeRole] });
  void queryClient.invalidateQueries({ queryKey: ['clients', 'me', 'calendar'] });
  void queryClient.invalidateQueries({ queryKey: ['coach'] });
  void queryClient.invalidateQueries({ queryKey: ['clients', 'me', 'routine'] });
  void queryClient.invalidateQueries({ queryKey: ['clients', 'me', 'plan-days'] });
}

export function useAcceptCallProposalMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation();
  return useMutation({
    networkMode: 'always',
    retry: false,
    onSuccess: () => toast.success(t('coachWorkspace.saved', { defaultValue: 'Guardado' })),
    onError: (error: Error) => toast.error(error.message),
    mutationFn: (proposalId: string) => {
      if (!auth) throw new Error('Missing authenticated context');
      return createApiClient(auth).post(`/calls/proposals/${proposalId}/accept`, {});
    },
    onSettled: () => refreshChat(queryClient, auth),
  });
}

export function useCounterCallProposalMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation();
  return useMutation({
    networkMode: 'always',
    retry: false,
    onSuccess: () => toast.success(t('coachWorkspace.saved', { defaultValue: 'Guardado' })),
    onError: (error: Error) => toast.error(error.message),
    mutationFn: (input: { proposalId: string; time: string }) => {
      if (!auth) throw new Error('Missing authenticated context');
      return createApiClient(auth).post(`/calls/proposals/${input.proposalId}/counter`, { time: input.time });
    },
    onSettled: () => refreshChat(queryClient, auth),
  });
}

export async function postChatUpload(
  auth: { accessToken: string; activeRole: 'admin' | 'coach' | 'client' },
  threadId: string,
  form: FormData,
): Promise<{
  fileName: string;
  kind: 'AUDIO' | 'IMAGE' | 'PDF' | 'VIDEO';
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
}> {
  const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';
  const response = await fetch(`${baseUrl}/files/chat-upload`, {
    body: form,
    headers: {
      Authorization: `Bearer ${auth.accessToken}`,
      'X-Active-Role': auth.activeRole,
    },
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error('Chat upload failed');
  }
  const body: unknown = await response.json();
  if (!isUploadedChatFile(body)) {
    throw new Error('Chat upload failed');
  }
  return body;
}

function isUploadedChatFile(value: unknown): value is {
  fileName: string;
  kind: 'AUDIO' | 'IMAGE' | 'PDF' | 'VIDEO';
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
} {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.fileName === 'string' &&
    (record.kind === 'AUDIO' || record.kind === 'IMAGE' || record.kind === 'PDF' || record.kind === 'VIDEO') &&
    typeof record.mimeType === 'string' &&
    typeof record.sizeBytes === 'number' &&
    typeof record.storagePath === 'string' &&
    record.storagePath.length > 0
  );
}

export function useUploadPolicyMutation() {
  const auth = useAuth();
  return useMutation({
    mutationFn: (input: { fileName: string; mimeType: string; sizeBytes: number; threadId: string }) => {
      if (!auth) {
        throw new Error('Missing authenticated context');
      }
      return createApiClient(auth).post<UploadPolicy>('/files/upload-policy', input);
    },
  });
}

function useAuth() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const activeRole = useAuthStore((state) => state.activeRole);
  const userId = useAuthStore((state) => state.userId);
  if (!accessToken || !activeRole) {
    return null;
  }
  return { accessToken, activeRole, userId };
}
