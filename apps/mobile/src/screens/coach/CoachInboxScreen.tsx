import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import type { ChatMessage, ClientListResponse } from '@trainerpro/shared';
import { useCoachQuery } from '../../data/hooks/useCoachData';
import { useChatHistoryQuery } from '../../data/hooks/useChatHistoryQuery';
import { useThreadQuery } from '../../data/hooks/useChat';
import type { Triage } from '../../features/coach/coach-triage-model';
import { CoachNavRow, CoachSectionLabel } from '../../features/coach/CoachRows';
import { CoachField, CoachPage, CoachStatus, useCoachUi } from '../../features/coach/CoachUi';
import { useCoachCopy } from './coach-copy';

export function CoachInboxScreen(props: { onOpen: (clientId: string) => void }): React.JSX.Element {
  const c = useCoachCopy();
  const ui = useCoachUi();
  const [search, setSearch] = useState('');
  const clients = useCoachQuery<ClientListResponse>('/clients');
  const triage = useCoachQuery<Triage>('/coach/triage');
  const unread = triage.data?.chat ?? [];
  const needle = search.trim().toLocaleLowerCase();
  const found = useMemo(() => {
    if (!needle) return [];
    return (clients.data?.items ?? []).filter((client) =>
      [client.firstName, client.lastName].join(' ').toLocaleLowerCase().includes(needle),
    );
  }, [clients.data?.items, needle]);
  return (
    <CoachPage title={c('chat')}>
      <CoachField label={c('inboxSearch')} value={search} onChange={setSearch} />
      <CoachStatus query={triage} />
      {needle ? (
        <View style={ui.field}>
          <CoachSectionLabel>{c('search')}</CoachSectionLabel>
          {found.map((client) => (
            <CoachNavRow
              key={client.id}
              onPress={() => props.onOpen(client.id)}
              title={[client.firstName, client.lastName].join(' ')}
            />
          ))}
        </View>
      ) : (
        <View style={ui.field}>
          <CoachSectionLabel>{c('queueChat')}</CoachSectionLabel>
          {unread.length === 0 ? <Text style={ui.muted}>{c('inboxEmpty')}</Text> : null}
          {unread.map((row) => (
            <UnreadRow
              clientId={row.clientId}
              key={row.clientId}
              name={row.name}
              onPress={() => props.onOpen(row.clientId)}
              since={row.since}
            />
          ))}
        </View>
      )}
    </CoachPage>
  );
}

function UnreadRow(props: { clientId: string; name: string; onPress: () => void; since: string }): React.JSX.Element {
  const c = useCoachCopy();
  const thread = useThreadQuery(props.clientId, { polling: false });
  const history = useChatHistoryQuery(thread.data?.id ?? '', { polling: false });
  const excerpt = latestText(history.data);
  const since = c('unreadSince', { date: shortWhen(props.since) });
  return (
    <CoachNavRow
      badge={'●'}
      onPress={props.onPress}
      subtitle={[excerpt, since].filter(Boolean).join(' · ')}
      title={props.name}
    />
  );
}

function latestText(messages: ChatMessage[] | undefined): string {
  const text = [...(messages ?? [])]
    .reverse()
    .find((message) => message.text?.trim())
    ?.text?.trim();
  if (!text) return '';
  return text.length > 80 ? text.slice(0, 78) + '…' : text;
}

function shortWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, { day: 'numeric', hour: '2-digit', minute: '2-digit', month: 'short' });
}
