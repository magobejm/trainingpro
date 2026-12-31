import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CompactLoadingNotice, QueryResult } from '../../components/AsyncStatus';
import { useClientsQuery } from '../../data/hooks/useClientsQuery';
import { Banner, Button, TextField, colors, fontSize, radius, space, useBreakpoint } from '@trainerpro/ui';
import '../../i18n';
import {
  useChatMessagesQuery,
  useCoachChatInboxQuery,
  useCoachThreadQuery,
  useSendChatMessageMutation,
} from '../../data/hooks/useChat';
import { formatPresenceLabel } from '../../data/hooks/useChatPresence';
import { AttachmentsPicker, type AttachmentDraft } from '../../features/chat/AttachmentsPicker';
import { ChatHistoryPanel } from '../../features/chat/ChatHistoryPanel';
import { Breadcrumbs } from '../../layout/Breadcrumbs';
import { buildClientCrumbs } from '../../layout/crumbs';
import { LIST_KEYS } from '../../layout/list-context';
import { useMenuEpoch } from '../../layout/menu-client-context';
import { reviveClientId, useListContext, useRouteClient } from '../../layout/useListContext';
import { ChatClientAvatar, ChatInboxList } from './ChatInboxList';
import { buildProvisionalInboxItems, chatInboxRows } from './chat-inbox-rows';
import { styles as clientStyles } from './clients-screen.styles';

type ChatSelection = { clientId: string; fromProfile: boolean };

export function ChatScreen(): React.JSX.Element {
  const vm = useChatViewModel();
  return <ChatView {...vm} />;
}

function useChatViewModel() {
  const { i18n, t } = useTranslation();
  const inboxQuery = useCoachChatInboxQuery();
  const clientsQuery = useClientsQuery();
  const [client, setClient] = useListContext(LIST_KEYS.chat, { clientId: '', fromProfile: false }, reviveChat);
  const clientId = client.clientId;
  const setClientId = (nextId: string) =>
    setClient((prev) => ({ clientId: nextId, fromProfile: nextId === prev.clientId && prev.fromProfile }));
  useLeaveProfileOrigin(setClient);
  useRouteClient(clientId);
  const threadQuery = useCoachThreadQuery(clientId);
  const threadId = threadQuery.data?.id ?? '';
  const messagesQuery = useChatMessagesQuery(threadId);
  const inboxItems = useMemo(() => {
    if (inboxQuery.data && inboxQuery.data.length > 0) return inboxQuery.data;
    if (inboxQuery.isLoading) return buildProvisionalInboxItems(clientsQuery.data ?? []);
    return inboxQuery.data ?? [];
  }, [clientsQuery.data, inboxQuery.data, inboxQuery.isLoading]);
  const inboxRows = useMemo(() => chatInboxRows(inboxItems, t, i18n.language), [i18n.language, inboxItems, t]);
  const selected = inboxRows.find((item) => item.clientId === clientId);
  return {
    clientId,
    clientName: selected?.name ?? '',
    fromProfile: client.fromProfile && clientId.length > 0,
    inboxQuery,
    inboxRows,
    messagesQuery,
    setClientId,
    threadQuery,
    t,
    threadId,
  };
}

function reviveChat(stored: ChatSelection | null, initial: ChatSelection): ChatSelection {
  const revived = reviveClientId(stored, initial);
  return { clientId: revived.clientId, fromProfile: Boolean(stored?.clientId && stored.fromProfile) };
}

function useLeaveProfileOrigin(setClient: React.Dispatch<React.SetStateAction<ChatSelection>>): void {
  const epoch = useMenuEpoch();
  const seen = useRef(epoch);
  useEffect(() => {
    if (seen.current === epoch) return;
    seen.current = epoch;
    setClient((prev) => ({ ...prev, fromProfile: false }));
  }, [epoch, setClient]);
}

function useMessageComposer(threadId: string, t: (key: string) => string) {
  const sendMessage = useSendChatMessageMutation(threadId);
  const [text, setText] = useState('');
  const [sentVersion, setSentVersion] = useState(0);
  const [error, setError] = useState('');
  const [attachments, setAttachments] = useState<AttachmentDraft[]>([]);
  const canSend = useMemo(() => canSendMessage(text, attachments, threadId), [attachments, text, threadId]);
  const onAttach = (attachment: AttachmentDraft) => setAttachments((current) => [...current, attachment]);
  const onSend = () =>
    sendChatMessage(canSend, sendMessage, {
      attachments,
      onSent: () => setSentVersion((value) => value + 1),
      setAttachments,
      setError,
      setText,
      t,
      text,
    });
  const sending = sendMessage.isPending;
  return { attachments, canSend, error, onAttach, onSend, sending, setError, setText, text, sentVersion };
}

async function sendChatMessage(
  canSend: boolean,
  mutation: ReturnType<typeof useSendChatMessageMutation>,
  state: {
    attachments: AttachmentDraft[];
    onSent: () => void;
    setAttachments: (value: AttachmentDraft[]) => void;
    setError: (value: string) => void;
    setText: (value: string) => void;
    t: (key: string) => string;
    text: string;
  },
): Promise<void> {
  if (!canSend) {
    return;
  }
  try {
    await mutation.mutateAsync({ attachments: state.attachments, text: state.text });
    state.setText('');
    state.setAttachments([]);
    state.setError('');
    state.onSent();
  } catch {
    state.setError(state.t('coach.chat.error'));
  }
}

function canSendMessage(text: string, attachments: AttachmentDraft[], threadId: string): boolean {
  const hasText = text.trim().length > 0;
  return (hasText || attachments.length > 0) && threadId.length > 0;
}

type ChatModel = ReturnType<typeof useChatViewModel>;
type ViewModel = ChatModel & ReturnType<typeof useMessageComposer>;

function ChatView(props: ChatModel) {
  return (
    <ScrollView contentContainerStyle={styles.page}>
      {props.fromProfile ? <ChatOriginBar clientId={props.clientId} clientName={props.clientName} t={props.t} /> : null}
      <ChatHeader
        subtitle={props.t('coach.chat.subtitle')}
        title={props.t('coach.chat.title')}
        retentionTitle={props.t('coach.chat.retention.title')}
        retentionSubtitle={props.t('coach.chat.retention.subtitle')}
      />
      <ChatWorkspace {...props} />
    </ScrollView>
  );
}

function ChatWorkspace(props: ChatModel): React.JSX.Element {
  const wide = useBreakpoint() !== 'sm';
  return (
    <View style={[styles.workspace, wide ? styles.workspaceWide : null]}>
      <View style={wide ? styles.inboxPane : styles.fullPane}>{renderInbox(props)}</View>
      <View style={wide ? styles.threadPane : styles.fullPane}>
        {props.clientId ? (
          <ChatConversationContainer key={props.threadId} {...props} />
        ) : (
          <Text style={styles.pickConversation}>{props.t('coach.chat.pickConversation')}</Text>
        )}
      </View>
    </View>
  );
}

function ChatConversationContainer(props: ChatModel): React.JSX.Element {
  const composer = useMessageComposer(props.threadId, props.t);
  return <ChatConversation {...props} {...composer} />;
}
function ChatConversation(props: ViewModel): React.JSX.Element {
  const selectedClient = props.inboxRows.find((client) => client.clientId === props.clientId);
  const presence = props.threadQuery.isError ? null : (props.threadQuery.data?.peerPresence ?? null);
  const presenceDisplay = formatPresenceLabel(presence, props.t);
  return (
    <View style={styles.conversationFrame}>
      <View style={styles.conversationHeader}>
        <ChatClientAvatar avatarUrl={selectedClient?.avatarUrl ?? null} name={selectedClient?.name ?? ''} />
        <View style={styles.conversationTitleWrap}>
          <Text numberOfLines={1} style={styles.conversationName}>
            {selectedClient?.name ?? props.t('coach.chat.title')}
          </Text>
          {selectedClient?.distinction ? (
            <Text numberOfLines={1} style={styles.conversationDistinction}>
              {selectedClient.distinction}
            </Text>
          ) : null}
          {presenceDisplay ? (
            <View style={styles.presenceRow}>
              {presenceDisplay.isOnline ? <View style={styles.presenceDot} /> : null}
              <Text numberOfLines={1} style={styles.presenceLabel}>
                {presenceDisplay.label}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      <ChatMessagesPanel {...props} />
      <ChatComposer {...props} />
    </View>
  );
}

function ChatOriginBar(props: { clientId: string; clientName: string; t: ChatModel['t'] }): React.JSX.Element {
  const crumbs = buildClientCrumbs({
    clientId: props.clientId,
    clientName: props.clientName,
    mode: 'chat',
    t: props.t,
  });
  return (
    <View style={clientStyles.breadcrumbCard}>
      <Breadcrumbs accessibilityLabel={props.t('app.breadcrumb')} crumbs={crumbs} />
    </View>
  );
}

function ChatHeader(props: { retentionSubtitle: string; retentionTitle: string; subtitle: string; title: string }) {
  return (
    <>
      <Text style={styles.title}>{props.title}</Text>
      <Text style={styles.subtitle}>{props.subtitle}</Text>
      <Banner subtitle={props.retentionSubtitle} title={props.retentionTitle} />
    </>
  );
}

function ChatComposer(props: ViewModel) {
  return (
    <View style={styles.inputPanel}>
      <TextField multiline onChangeText={props.setText} placeholder={props.t('coach.chat.placeholder')} value={props.text} />
      <AttachmentsPicker onAttach={props.onAttach} onError={props.setError} threadId={props.threadId} />
      {props.attachments.map((item) => (
        <Text key={item.storagePath} style={styles.draft}>
          {item.fileName}
        </Text>
      ))}
      {props.error ? <Text style={styles.error}>{props.error}</Text> : null}
      <Button label={props.t('coach.chat.send')} loading={props.sending} onPress={props.onSend} />
    </View>
  );
}

function renderInbox(props: ChatModel): React.JSX.Element {
  const syncing = props.inboxRows.length > 0 && (props.inboxQuery.isLoading || props.inboxQuery.isPlaceholderData);
  return (
    <QueryResult
      emptyTitle={props.t('coach.clients.empty')}
      skeleton={'rows'}
      error={props.inboxQuery.error}
      isError={props.inboxQuery.isError && props.inboxRows.length === 0}
      isLoading={props.inboxQuery.isLoading && props.inboxRows.length === 0}
      itemCount={props.inboxRows.length}
      onRetry={() => void props.inboxQuery.refetch()}
    >
      {syncing ? <CompactLoadingNotice label={props.t('coach.chat.syncingInbox')} /> : null}
      <ChatInboxList onSelect={props.setClientId} rows={props.inboxRows} selectedId={props.clientId} />
    </QueryResult>
  );
}

function ChatMessagesPanel(props: ViewModel): React.JSX.Element | null {
  const messages = props.messagesQuery.data ?? [];

  if (props.inboxQuery.isError && props.inboxRows.length === 0) {
    return null;
  }
  const waitingForThread = props.clientId.length > 0 && props.threadId.length === 0 && !props.threadQuery.isError;
  const isLoadingMessages = props.threadQuery.isLoading || props.messagesQuery.isLoading || waitingForThread;
  if (isLoadingMessages && messages.length === 0 && !props.threadQuery.isError && !props.messagesQuery.isError) {
    return <CompactLoadingNotice label={props.t('coach.chat.loadingMessages')} />;
  }
  return (
    <QueryResult
      emptyTitle={props.t('coach.chat.empty')}
      skeleton={'rows'}
      error={props.threadQuery.error ?? props.messagesQuery.error}
      isError={props.threadQuery.isError || props.messagesQuery.isError}
      isLoading={isLoadingMessages}
      itemCount={messages.length || (!props.messagesQuery.isLoading && !props.messagesQuery.isError ? 1 : 0)}
      onRetry={() => {
        void props.threadQuery.refetch();
        void props.messagesQuery.refetch();
      }}
    >
      <ChatHistoryPanel key={props.threadId} query={props.messagesQuery} sentVersion={props.sentVersion} t={props.t} />
    </QueryResult>
  );
}

const styles = StyleSheet.create({
  draft: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    fontWeight: '700',
  },
  conversationFrame: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    width: '100%',
  },
  conversationHeader: {
    alignItems: 'center',
    backgroundColor: colors.chartTeal,
    flexDirection: 'row',
    gap: space.md,
    minHeight: 64,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  conversationDistinction: {
    color: colors.onPrimary,
    fontSize: fontSize.xs,
    opacity: 0.9,
  },
  conversationName: {
    color: colors.onPrimary,
    fontSize: fontSize.md,
    fontWeight: '700',
  },
  conversationTitleWrap: {
    flex: 1,
    gap: 2,
  },
  presenceDot: {
    backgroundColor: colors.success,
    borderColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    height: 8,
    width: 8,
  },
  presenceLabel: {
    color: colors.onPrimary,
    fontSize: fontSize.xs,
    fontWeight: '600',
    opacity: 0.9,
  },
  presenceRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  error: {
    color: colors.danger,
    fontSize: fontSize.xs,
    fontWeight: '700',
  },
  inputPanel: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    gap: space.sm,
    padding: space.md,
    width: '100%',
  },
  messages: {
    flexGrow: 1,
    gap: space.sm,
    justifyContent: 'flex-end',
    padding: space.md,
    width: '100%',
  },
  messagesViewport: {
    backgroundColor: colors.background,
    height: 420,
    maxHeight: 520,
    minHeight: 260,
    width: '100%',
  },
  fullPane: {
    width: '100%',
  },
  inboxPane: {
    flexBasis: 320,
    flexGrow: 0,
    flexShrink: 0,
    maxWidth: 360,
    width: 320,
  },
  page: {
    backgroundColor: colors.background,
    gap: space.md,
    minHeight: '100%',
    padding: space.lg,
  },
  pickConversation: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    padding: space.lg,
  },
  threadPane: {
    flex: 1,
    minWidth: 0,
  },
  workspace: {
    gap: space.md,
    width: '100%',
  },
  workspaceWide: {
    alignItems: 'stretch',
    flexDirection: 'row',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.xxl,
    fontWeight: '800',
  },
});
