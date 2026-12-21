import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Animated, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent, ViewToken } from 'react-native';
import { groupChatTimeline, type ChatMessage, type ChatTimelineItem } from '@trainerpro/shared';
import type { useChatMessagesQuery } from '../../data/hooks/useChat';
import { ChatNoticeGroup } from './ChatNoticeGroup';
import { useChatListAnchor } from './useChatListAnchor';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import {
  appendedMessageCount,
  floatingDateForTopMessage,
  messageDateLabel,
  messageDay,
  shouldLoadHistory,
} from './chat-history-list-state';

type Props = {
  query: ReturnType<typeof useChatMessagesQuery>;
  renderMessage: (message: ChatMessage) => React.ReactElement;
  sentVersion: number;
};

type FloatingDateState = {
  dayKey: string;
  createdAt: string;
  hiddenByInline: boolean;
};

export function ChatHistoryList({ query, renderMessage, sentVersion }: Props): React.JSX.Element {
  const { t, i18n } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const list = useRef<FlatList<ChatTimelineItem>>(null);
  const data = useMemo(() => groupChatTimeline(query.data ?? []), [query.data]);
  const floating = useFloatingDatePill(list, data);
  const reading = useListReading({
    data,
    list,
    onBeginReading: floating.reveal,
    onScrollActivity: floating.onScrollActivity,
    query,
    sentVersion,
  });
  const floatingHandlerRef = useRef(floating.onViewableItemsChanged);
  floatingHandlerRef.current = floating.onViewableItemsChanged;
  const onViewableItemsChanged = useRef((info: { viewableItems: ViewToken<ChatTimelineItem>[] }) => {
    reading.anchor.onViewableItemsChanged(info);
    floatingHandlerRef.current(info.viewableItems);
  }).current;
  const dayLabels = { today: t('chat.history.today'), yesterday: t('chat.history.yesterday') };
  const floatingLabel =
    floating.state && !floating.state.hiddenByInline
      ? messageDateLabel(floating.state.createdAt, i18n.language, dayLabels)
      : '';
  return (
    <View style={styles.area}>
      <FlatList
        testID={'chat-history-mobile-viewport'}
        contentContainerStyle={styles.content}
        data={data}
        initialNumToRender={20}
        keyExtractor={(message) => message.id}
        windowSize={9}
        ListEmptyComponent={<Text style={styles.status}>{t('chat.history.empty')}</Text>}
        ListHeaderComponent={<HistoryStatus query={query} retry={() => void reading.loadOlder()} />}
        maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
        onContentSizeChange={reading.onContentSizeChange}
        onLayout={reading.onLayout}
        onScroll={reading.onScroll}
        onScrollBeginDrag={reading.beginReading}
        onTouchStart={reading.beginReading}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 1 }}
        ref={list}
        renderItem={({ item, index }) => {
          const dayKey = messageDay(item.createdAt);
          const prevKey = index > 0 ? messageDay(data[index - 1]?.createdAt ?? '') : '';
          return (
            <View style={styles.item}>
              {index === 0 || prevKey !== dayKey ? (
                <View nativeID={'chat-day-' + dayKey} style={styles.datePill}>
                  <Text style={styles.dateText}>{messageDateLabel(item.createdAt, i18n.language, dayLabels)}</Text>
                </View>
              ) : null}
              <View
                nativeID={'chat-message-' + item.id}
                ref={(row) => {
                  if (row) reading.anchor.rows.current.set(item.id, row);
                  else reading.anchor.rows.current.delete(item.id);
                }}
                onLayout={() => reading.anchor.restore(data[0]?.id)}
              >
                {item.kind === 'message' ? renderMessage(item.message) : <ChatNoticeGroup messages={item.messages} />}
              </View>
            </View>
          );
        }}
        scrollEventThrottle={16}
        style={styles.area}
      />
      {floatingLabel ? (
        <Animated.View pointerEvents={'none'} style={[styles.floatingDateWrap, { opacity: floating.opacity }]}>
          <View style={[styles.datePill, styles.floatingDatePill]}>
            <Text style={styles.dateText}>{floatingLabel}</Text>
          </View>
        </Animated.View>
      ) : null}
      {reading.unread > 0 ? (
        <Pressable accessibilityRole={'button'} onPress={reading.jumpToEnd} style={styles.newMessages}>
          <Text style={styles.newMessagesText}>{t('chat.history.newMessages', { count: reading.unread })}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function readWebFloatingState(node: HTMLElement, messages: ChatTimelineItem[]): FloatingDateState | null {
  const viewport = node.getBoundingClientRect();
  const rows = [...node.querySelectorAll<HTMLElement>('[id^="chat-message-"]')];
  const topRow = rows.find((element) => {
    const rect = element.getBoundingClientRect();
    return rect.bottom > viewport.top && rect.top < viewport.bottom;
  });
  if (!topRow) return null;
  const topId = topRow.id.slice('chat-message-'.length);
  const resolved = floatingDateForTopMessage(topId, messages);
  if (!resolved) return null;
  const dayPill = node.querySelector<HTMLElement>(`[id^="chat-day-${resolved.dayKey}"]`);
  const pillRect = dayPill?.getBoundingClientRect();
  const hiddenByInline = Boolean(pillRect && pillRect.bottom > viewport.top && pillRect.top < viewport.bottom);
  return { dayKey: resolved.dayKey, createdAt: resolved.createdAt, hiddenByInline };
}

function useFloatingDatePill(list: React.RefObject<FlatList<ChatTimelineItem> | null>, data: ChatTimelineItem[]) {
  const dataRef = useRef(data);
  dataRef.current = data;
  const opacity = useRef(new Animated.Value(0)).current;
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animRef = useRef<Animated.CompositeAnimation | null>(null);
  const isVisibleRef = useRef(false);
  const [state, setState] = useState<FloatingDateState | null>(null);

  const applyState = (next: FloatingDateState | null) => {
    setState((prev) => {
      if (
        prev?.dayKey === next?.dayKey &&
        prev?.createdAt === next?.createdAt &&
        prev?.hiddenByInline === next?.hiddenByInline
      ) {
        return prev;
      }
      return next;
    });
  };

  const syncWeb = () => {
    if (Platform.OS !== 'web') return;
    const node = list.current?.getScrollableNode() as HTMLElement | undefined;
    if (node) applyState(readWebFloatingState(node, dataRef.current));
  };

  const reveal = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (!isVisibleRef.current) {
      isVisibleRef.current = true;
      animRef.current?.stop();
      const showAnim = Animated.timing(opacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: Platform.OS !== 'web',
      });
      animRef.current = showAnim;
      showAnim.start();
    }
    hideTimerRef.current = setTimeout(() => {
      isVisibleRef.current = false;
      animRef.current?.stop();
      const hideAnim = Animated.timing(opacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: Platform.OS !== 'web',
      });
      animRef.current = hideAnim;
      hideAnim.start();
    }, 1200);
  };

  const onViewableItemsChanged = (viewableItems: ViewToken<ChatTimelineItem>[]) => {
    if (Platform.OS === 'web') {
      syncWeb();
      return;
    }
    const topId = viewableItems.find((token) => token.isViewable)?.item.id;
    const resolved = floatingDateForTopMessage(topId, dataRef.current);
    applyState(
      resolved ? { dayKey: resolved.dayKey, createdAt: resolved.createdAt, hiddenByInline: resolved.isDayStart } : null,
    );
  };

  useEffect(() => {
    if (data.length === 0) applyState(null);
  }, [data.length]);

  useEffect(
    () => () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      animRef.current?.stop();
    },
    [],
  );

  return {
    state,
    opacity,
    reveal,
    onScrollActivity: () => {
      syncWeb();
      reveal();
    },
    onViewableItemsChanged,
  };
}

function useWebReadingEvents(list: React.RefObject<FlatList<ChatTimelineItem> | null>, onBeginReading: () => void) {
  const callbackRef = useRef(onBeginReading);
  callbackRef.current = onBeginReading;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = list.current?.getScrollableNode() as EventTarget | undefined;
    const events = ['wheel', 'pointerdown', 'keydown'];
    const handle = () => callbackRef.current();
    events.forEach((event) => node?.addEventListener(event, handle));
    return () => events.forEach((event) => node?.removeEventListener(event, handle));
  }, [list]);
}

function useOlderLoader(
  anchor: ReturnType<typeof useChatListAnchor<ChatTimelineItem>>,
  data: ChatTimelineItem[],
  query: Props['query'],
) {
  const loading = useRef(false);
  return async () => {
    if (loading.current || query.isLoadingOlder) return;
    loading.current = true;
    try {
      await anchor.capture(data[0]?.id);
      await query.loadOlder();
    } finally {
      loading.current = false;
    }
  };
}

function useListReading(params: {
  data: ChatTimelineItem[];
  list: React.RefObject<FlatList<ChatTimelineItem> | null>;
  onBeginReading: () => void;
  onScrollActivity: () => void;
  query: Props['query'];
  sentVersion: number;
}) {
  const { data, list, onBeginReading, onScrollActivity, query, sentVersion } = params;
  const anchor = useChatListAnchor<ChatTimelineItem>(list);
  const initialized = useRef(false);
  const positioning = useRef(true);
  const interacted = useRef(false);
  const beginReading = () => {
    anchor.cancel();
    interacted.current = true;
    positioning.current = false;
    onBeginReading();
  };
  useWebReadingEvents(list, beginReading);
  const viewportHeight = useRef(0);
  const contentHeight = useRef(0);
  const previous = useRef<ChatTimelineItem[]>([]);
  const nearBottom = useRef(true);
  const follow = useRef(true);
  const [unread, setUnread] = useState(0);
  const loadOlder = useOlderLoader(anchor, data, query);
  const positionAtEnd = () => {
    if (!viewportHeight.current || !contentHeight.current) return;
    list.current?.scrollToOffset({
      offset: Math.max(0, contentHeight.current - viewportHeight.current),
      animated: false,
    });
    requestAnimationFrame(() => {
      initialized.current = true;
      positioning.current = false;
    });
  };
  const jumpToEnd = () => {
    anchor.cancel();
    interacted.current = false;
    nearBottom.current = true;
    follow.current = true;
    positioning.current = true;
    setUnread(0);
    positionAtEnd();
  };
  useLayoutEffect(() => {
    const added = appendedMessageCount(previous.current, data);
    previous.current = data;
    if (!added) return;
    if (nearBottom.current) follow.current = true;
    else setUnread((count) => count + added);
  }, [data]);
  useLayoutEffect(() => {
    jumpToEnd();
    follow.current = true;
  }, [sentVersion]);
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    anchor.offset.current = contentOffset.y;
    onScrollActivity();
    const isNearBottom = contentSize.height - layoutMeasurement.height - contentOffset.y < 96;
    if (!isNearBottom && (positioning.current || !interacted.current)) return;
    nearBottom.current = isNearBottom;
    if (nearBottom.current) setUnread(0);
    else if (initialized.current && interacted.current) follow.current = false;
    if (
      initialized.current &&
      interacted.current &&
      !anchor.pending.current &&
      shouldLoadHistory(contentOffset.y, query.hasOlder, query.isLoadingOlder, query.historyError)
    )
      void loadOlder();
  };
  const onContentSizeChange = (_width: number, height: number) => {
    contentHeight.current = height;
    anchor.restore(data[0]?.id);
    if (follow.current && data.length) {
      positioning.current = true;
      requestAnimationFrame(positionAtEnd);
    }
  };
  const onLayout = (event: import('react-native').LayoutChangeEvent) => {
    viewportHeight.current = event.nativeEvent.layout.height;
    if (follow.current && data.length) requestAnimationFrame(positionAtEnd);
  };
  return { anchor, unread, jumpToEnd, onScroll, onContentSizeChange, onLayout, loadOlder, beginReading };
}

function HistoryStatus({ query, retry }: { query: Props['query']; retry: () => void }) {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.historyStatus}>
      {query.isLoadingOlder ? (
        <ActivityIndicator color={theme.accent} />
      ) : (
        <>
          {!query.hasOlder && !query.isLoading ? <Text style={styles.status}>{t('chat.history.start')}</Text> : null}
          {query.historyError ? <RetryNotice label={t('chat.history.error')} retry={retry} /> : null}
          {query.refreshError || query.isError ? (
            <RetryNotice label={t('chat.history.refreshError')} retry={() => void query.refetch()} />
          ) : null}
        </>
      )}
    </View>
  );
}

function RetryNotice({ label, retry }: { label: string; retry: () => void }) {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.notice}>
      <Text style={styles.error}>{label}</Text>
      <Pressable accessibilityRole={'button'} onPress={retry}>
        <Text style={styles.retry}>{t('chat.history.retry')}</Text>
      </Pressable>
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    area: { flex: 1, minHeight: 0 },
    content: { padding: 16, paddingBottom: 8, flexGrow: 1 },
    item: { paddingVertical: 4 },
    status: { alignItems: 'center', paddingVertical: 8, color: t.textMuted },
    historyStatus: { minHeight: 72, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
    notice: { alignItems: 'center', gap: 6, paddingVertical: 8 },
    error: { color: t.error, fontSize: 12 },
    retry: { color: t.accentText, fontWeight: '700' },
    datePill: {
      alignSelf: 'center',
      backgroundColor: t.accentSoft,
      borderColor: t.border,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      marginVertical: 8,
      paddingHorizontal: 12,
      paddingVertical: 4,
    },
    floatingDateWrap: {
      alignSelf: 'center',
      position: 'absolute',
      top: 8,
      zIndex: 10,
    },
    floatingDatePill: {
      elevation: 3,
      marginVertical: 0,
      shadowColor: t.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 6,
    },
    dateText: { color: t.accentText, fontSize: 11, fontWeight: '600' },
    newMessages: {
      alignSelf: 'center',
      backgroundColor: t.accent,
      borderRadius: t.radiusFull,
      paddingHorizontal: 16,
      paddingVertical: 10,
      marginBottom: 6,
    },
    newMessagesText: { color: t.textOnNavy, fontWeight: '700' },
  });
}
