import { useFeedbackMutation } from './useFeedbackMutation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '@trainerpro/ui';
import { CHAT_PRESENCE_POLL_MS, type ChatCallProposal, type ChatMessage, type ChatPeerPresence } from '@trainerpro/shared';
import type { ClientView } from '@trainerpro/shared';
import { buildProvisionalInboxItems } from '../../screens/coach/chat-inbox-rows';
import type { Triage } from '../../screens/coach/coach-triage.sections';
import { createApiClient } from '../api-client';
import { useAuth, type Auth } from './use-api-auth';
import { clientsListQueryKey } from './useClientsQuery';

export type { ChatCallProposal, ChatMessage };

type UploadPolicy = {
  kind: 'AUDIO' | 'IMAGE' | 'PDF' | 'VIDEO';
  maxSizeBytes: number;
  path: string;
};

export type CoachChatInboxItem = {
  avatarUrl: null | string;
  clientId: string;
  email: string;
  lastMessageAt: null | string;
  lastMessagePreview: null | string;
  name: string;
  unread: boolean;
};

export function coachChatInboxQueryKey(role: string | null | undefined) {
  return ['chat-inbox', role] as const;
}

export function fetchCoachChatInbox(auth: Pick<Auth, 'accessToken' | 'activeRole'>): Promise<CoachChatInboxItem[]> {
  return createApiClient(auth).get<CoachChatInboxItem[]>('/chat/threads');
}

export function useCoachChatInboxQuery() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const enabled = Boolean(auth) && auth?.activeRole === 'coach';
  return useQuery({
    enabled,
    placeholderData: () => {
      if (!auth || auth.activeRole !== 'coach') return undefined;
      const clients = queryClient.getQueryData<ClientView[]>(clientsListQueryKey(auth.activeRole, auth.userId));
      const triage = queryClient.getQueryData<Triage>(['coach', 'triage', auth.userId]);
      const provisional = buildProvisionalInboxItems(clients ?? [], triage?.chat);
      return provisional.length > 0 ? provisional : undefined;
    },
    queryFn: () => fetchCoachChatInbox(auth!),
    queryKey: coachChatInboxQueryKey(auth?.activeRole),
    refetchInterval: enabled ? 10_000 : false,
    refetchIntervalInBackground: false,
  });
}

export function useCoachThreadQuery(clientId: string) {
  const auth = useAuth();
  const enabled = Boolean(auth) && clientId.length > 0;
  return useQuery({
    enabled,
    queryFn: () =>
      createApiClient(auth!).get<{ id: string; peerPresence?: ChatPeerPresence }>(`/chat/thread?clientId=${clientId}`),
    queryKey: ['chat-thread', auth?.activeRole, clientId],
    refetchInterval: enabled ? CHAT_PRESENCE_POLL_MS : false,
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
    mutationFn: (input: {
      attachments?: Array<{
        fileName: string;
        kind: 'AUDIO' | 'IMAGE' | 'PDF' | 'VIDEO';
        mimeType: string;
        sizeBytes: number;
        storagePath: string;
      }>;
      text?: string;
    }) => {
      if (!auth) {
        throw new Error('Missing authenticated context');
      }
      return createApiClient(auth).post('/chat/messages', { ...input, threadId });
    },
    onError: () => {
      toast.error(t('common.mutationError'));
    },
    onSuccess: () => {
      const queryKey = ['chat-messages', auth?.activeRole, threadId];
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: ['chat-inbox', auth?.activeRole] });
    },
  });
}

export async function postChatUpload(
  auth: { accessToken: string; activeRole: 'admin' | 'coach' | 'client' },
  _threadId: string,
  form: FormData,
): Promise<{
  fileName: string;
  kind: 'AUDIO' | 'IMAGE' | 'PDF' | 'VIDEO';
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
}> {
  let body: unknown;
  try {
    body = await createApiClient(auth).post<unknown>('/files/chat-upload', form);
  } catch {
    throw new Error('Chat upload failed');
  }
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

function invalidateChatAndCalendar(queryClient: ReturnType<typeof useQueryClient>, auth: ReturnType<typeof useAuth>) {
  void queryClient.invalidateQueries({ queryKey: ['chat-messages', auth?.activeRole] });
  void queryClient.invalidateQueries({ queryKey: ['calendar'] });
}

export function useCreateCallProposalMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  return useFeedbackMutation({
    mutationFn: (input: { clientId?: string; date: string; time: string }) => {
      if (!auth) throw new Error('Missing authenticated context');
      return createApiClient(auth).post<{ id: string; threadId: string }>('/calls/proposals', input);
    },
    onSettled: () => invalidateChatAndCalendar(queryClient, auth),
  });
}

export function useAcceptCallProposalMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  return useFeedbackMutation({
    mutationFn: (proposalId: string) => {
      if (!auth) throw new Error('Missing authenticated context');
      return createApiClient(auth).post(`/calls/proposals/${proposalId}/accept`, {});
    },
    onSettled: () => invalidateChatAndCalendar(queryClient, auth),
  });
}

export function useCounterCallProposalMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  return useFeedbackMutation({
    mutationFn: (input: { proposalId: string; time: string }) => {
      if (!auth) throw new Error('Missing authenticated context');
      return createApiClient(auth).post(`/calls/proposals/${input.proposalId}/counter`, { time: input.time });
    },
    onSettled: () => invalidateChatAndCalendar(queryClient, auth),
  });
}

export function useUploadPolicyMutation() {
  const auth = useAuth();
  const toast = useToast();
  const { t } = useTranslation();
  return useMutation({
    mutationFn: (input: { fileName: string; mimeType: string; sizeBytes: number; threadId: string }) => {
      if (!auth) {
        throw new Error('Missing authenticated context');
      }
      return createApiClient(auth).post<UploadPolicy>('/files/upload-policy', input);
    },
    onError: () => {
      toast.error(t('common.mutationError'));
    },
  });
}
