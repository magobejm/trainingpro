import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { useClientDayNotes, type ClientDayNoteItem } from '../../data/hooks/useClientCalendar';
import { OverlayBackHeader } from '../../shell/client/client-shell.primitives';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { ClientNoteDayEditor } from './ClientNoteDayEditor';
import { buildNoteRows, todayKey, type NoteRow } from './client-notes.helpers';

type Props = { onClose: () => void };

const SEARCH_WAIT_MS = 350;

export function ClientNotesScreen(props: Props): React.JSX.Element {
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(draft.trim()), SEARCH_WAIT_MS);
    return () => clearTimeout(timer);
  }, [draft]);
  const notes = useClientDayNotes(query);
  const items = notes.data?.pages.flatMap((page) => page.items) ?? [];
  if (editing) {
    return (
      <ClientNoteDayEditor
        date={editing}
        knownContent={contentFor(items, editing)}
        onClose={() => setEditing(null)}
        onShift={setEditing}
      />
    );
  }
  return (
    <NotesList
      draft={draft}
      hasNextPage={notes.hasNextPage}
      isError={notes.isError}
      isLoading={notes.isLoading}
      isRefreshing={notes.isRefetching && !notes.isFetchingNextPage}
      items={items}
      onClose={props.onClose}
      onEndReached={() => {
        if (notes.hasNextPage && !notes.isFetchingNextPage) void notes.fetchNextPage();
      }}
      onOpen={setEditing}
      onRefresh={() => void notes.refetch()}
      onSearch={setDraft}
      query={query}
    />
  );
}

function contentFor(items: ClientDayNoteItem[], date: string): string | null {
  return items.find((item) => item.date === date)?.content ?? null;
}

function NotesList(props: {
  draft: string;
  hasNextPage: boolean;
  isError: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  items: ClientDayNoteItem[];
  onClose: () => void;
  onEndReached: () => void;
  onOpen: (date: string) => void;
  onRefresh: () => void;
  onSearch: (value: string) => void;
  query: string;
}): React.JSX.Element {
  const { i18n, t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const rows = buildNoteRows(props.items, i18n.language);
  return (
    <View style={styles.screen}>
      <OverlayBackHeader onClose={props.onClose} title={t('client.diary.title')} />
      <TextInput
        onChangeText={props.onSearch}
        placeholder={t('client.diary.searchPlaceholder')}
        placeholderTextColor={theme.textMuted}
        style={styles.search}
        value={props.draft}
      />
      <Pressable onPress={() => props.onOpen(todayKey())} style={styles.today}>
        <Text style={styles.todayText}>{t('client.diary.today')}</Text>
      </Pressable>
      <NotesBody
        isError={props.isError}
        isLoading={props.isLoading}
        isRefreshing={props.isRefreshing}
        onEndReached={props.onEndReached}
        onOpen={props.onOpen}
        onRefresh={props.onRefresh}
        query={props.query}
        rows={rows}
        showFooter={props.hasNextPage}
      />
    </View>
  );
}

function NotesBody(props: {
  isError: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  onEndReached: () => void;
  onOpen: (date: string) => void;
  onRefresh: () => void;
  query: string;
  rows: NoteRow[];
  showFooter: boolean;
}): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  if (props.isLoading) return <ActivityIndicator color={theme.accentText} style={styles.spinner} />;
  if (props.isError) return <Text style={styles.empty}>{t('client.diary.loadError')}</Text>;
  if (props.rows.length === 0) {
    const key = props.query.length >= 2 ? 'client.diary.noResults' : 'client.diary.empty';
    return <Text style={styles.empty}>{t(key)}</Text>;
  }
  return (
    <FlatList
      data={props.rows}
      keyExtractor={(row) => row.key}
      ListFooterComponent={props.showFooter ? <ActivityIndicator color={theme.accentText} style={styles.footer} /> : null}
      onEndReached={props.onEndReached}
      onEndReachedThreshold={0.4}
      refreshControl={
        <RefreshControl
          colors={[theme.accentText]}
          onRefresh={props.onRefresh}
          refreshing={props.isRefreshing}
          tintColor={theme.accentText}
        />
      }
      renderItem={({ item }) => <NoteRowView onOpen={props.onOpen} row={item} />}
    />
  );
}

function NoteRowView(props: { onOpen: (date: string) => void; row: NoteRow }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  if (props.row.kind === 'month') return <Text style={styles.month}>{props.row.title}</Text>;
  const row = props.row;
  return (
    <Pressable onPress={() => props.onOpen(row.date)} style={styles.card}>
      <Text style={styles.date}>{row.label}</Text>
      <Text numberOfLines={2} style={styles.content}>
        {row.content}
      </Text>
    </Pressable>
  );
}

const createStyles = (t: MobileTheme) => ({
  card: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    marginHorizontal: 16,
    padding: 14,
  },
  content: { color: t.text, fontSize: 14, marginTop: 4 },
  date: { color: t.textStrong, fontWeight: '700' as const },
  empty: { color: t.textMuted, marginHorizontal: 16, marginTop: 24, textAlign: 'center' as const },
  footer: { marginVertical: 16 },
  month: {
    color: t.textMuted,
    fontSize: 13,
    fontWeight: '700' as const,
    marginBottom: 8,
    marginHorizontal: 16,
    marginTop: 8,
  },
  screen: { backgroundColor: t.bg, flex: 1 },
  search: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: 12,
    borderWidth: 1,
    color: t.textStrong,
    fontSize: 14,
    marginBottom: 12,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  spinner: { marginTop: 32 },
  today: {
    alignSelf: 'flex-start' as const,
    backgroundColor: t.accent,
    borderRadius: 12,
    marginBottom: 12,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  todayText: { color: t.textOnNavy, fontWeight: '700' as const },
});
