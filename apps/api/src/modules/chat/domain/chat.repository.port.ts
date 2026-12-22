import type { ChatPeerPresence, ChatPresencePreference } from '@trainerpro/shared';

export const CHAT_REPOSITORY = Symbol('CHAT_REPOSITORY');

export type ChatAttachmentInput = {
  fileName: string;
  kind: 'AUDIO' | 'IMAGE' | 'PDF' | 'VIDEO';
  mimeType: string;
  publicUrl?: null | string;
  sizeBytes: number;
  storagePath: string;
};

export type SendChatMessageInput = {
  attachments?: ChatAttachmentInput[];
  text?: string;
  threadId: string;
};

export type ResolveChatThreadInput = {
  clientId?: string;
};

export type ChatAttachmentView = {
  fileName: string;
  id: string;
  kind: 'AUDIO' | 'IMAGE' | 'PDF' | 'VIDEO';
  mimeType: string;
  publicUrl: null | string;
  sizeBytes: number;
  storagePath: string;
};

export type ChatCallProposalView = {
  date: string;
  id: string;
  initiatedBy: 'COACH' | 'CLIENT';
  lastProposedBy: 'COACH' | 'CLIENT';
  proposedTime: string;
  status: 'accepted' | 'cancelled' | 'pending';
};

export type ChatMessageView = {
  attachments: ChatAttachmentView[];
  callProposal: ChatCallProposalView | null;
  createdAt: Date;
  expiresAt: Date;
  id: string;
  senderRole: 'COACH' | 'CLIENT';
  senderSubject: string;
  text: null | string;
  threadId: string;
};

export type ChatThreadView = {
  clientId: string;
  coachMembershipId: string;
  coachPresence?: ChatPeerPresence;
  id: string;
  organizationId: string;
  peerName?: null | string;
  peerPresence: ChatPeerPresence;
  updatedAt: Date;
};

export type ChatInboxItemView = {
  avatarUrl: null | string;
  clientId: string;
  email: string;
  lastMessageAt: null | string;
  lastMessagePreview: null | string;
  name: string;
  unread: boolean;
};

export type ChatRepositoryPort = {
  getPresencePreference(
    context: import('../../../common/auth-context/auth-context').AuthContext,
  ): Promise<ChatPresencePreference>;
  listCoachInbox(context: import('../../../common/auth-context/auth-context').AuthContext): Promise<ChatInboxItemView[]>;
  listMessagesByThread(
    context: import('../../../common/auth-context/auth-context').AuthContext,
    threadId: string,
    before?: Date,
    beforeId?: string,
  ): Promise<ChatMessageView[]>;
  recordPresenceHeartbeat(
    context: import('../../../common/auth-context/auth-context').AuthContext,
    now: Date,
  ): Promise<{ ok: true }>;
  resolveThread(
    context: import('../../../common/auth-context/auth-context').AuthContext,
    input: ResolveChatThreadInput,
  ): Promise<ChatThreadView>;
  sendMessage(
    context: import('../../../common/auth-context/auth-context').AuthContext,
    input: SendChatMessageInput,
  ): Promise<ChatMessageView>;
  setPresencePreference(
    context: import('../../../common/auth-context/auth-context').AuthContext,
    showOnlineStatus: boolean,
  ): Promise<ChatPresencePreference>;
};
