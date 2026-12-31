import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { chatMessageDayKey, formatChatDayLabel, groupChatTimeline, type ChatTimelineItem } from '@trainerpro/shared';
import { Button, colors, fontSize, radius, shadow, space } from '@trainerpro/ui';
import type { useChatMessagesQuery } from '../../data/hooks/useChat';
import { ChatMessageBubble } from '../../screens/coach/components/ChatMessageBubble';
import { ChatNoticeGroup } from './ChatNoticeGroup';
import {
  captureChatAnchor,
  newChatMessageIds,
  resolveVisibleChatDay,
  restoreChatAnchor,
  type ChatAnchor,
  type VisibleChatDay,
} from './chat-history-scroll';

const FLOATING_DAY_FADE_MS = 1200;

type Props = {
  query: ReturnType<typeof useChatMessagesQuery>;
  sentVersion: number;
  t: (key: string, options?: Record<string, unknown>) => string;
};

export function ChatHistoryPanel(props: Props): React.JSX.Element {
  const { i18n } = useTranslation();
  const scroll = useRef<ScrollView>(null);
  const timeline = useMemo(() => groupChatTimeline(props.query.data), [props.query.data]);
  const floating = useFloatingChatDay(timeline, i18n.language, props.t);
  const reading = useChatReading(scroll, props, timeline, floating.syncVisibleDay);
  return (
    <>
      {props.query.refreshError ? (
        <View style={styles.status}>
          <Text>{props.t('chat.history.refreshError')}</Text>
          <Button
            label={props.t('chat.history.retry')}
            onPress={() => void props.query.refetch()}
            size={'sm'}
            variant={'secondary'}
          />
        </View>
      ) : null}
      <View style={styles.viewportShell}>
        <ScrollView
          ref={scroll}
          style={styles.viewport}
          contentContainerStyle={styles.messages}
          onScroll={reading.onScroll}
          scrollEventThrottle={16}
          onContentSizeChange={reading.onResize}
          keyboardShouldPersistTaps={'handled'}
          testID={'chat-history-viewport'}
        >
          <HistoryHeader query={props.query} onLoadOlder={reading.loadOlder} t={props.t} />
          {props.query.data.length === 0 ? <Text style={styles.statusText}>{props.t('chat.history.empty')}</Text> : null}
          <ChatMessagesList data={timeline} locale={i18n.language} t={props.t} />
        </ScrollView>
        <FloatingDayPill label={floating.label} visible={floating.visible} />
      </View>
      {reading.unread > 0 ? (
        <Button
          label={props.t('chat.history.newMessages', { count: reading.unread })}
          onPress={reading.scrollToEnd}
          variant={'secondary'}
        />
      ) : null}
    </>
  );
}

function HistoryHeader(props: { onLoadOlder: () => void; query: Props['query']; t: Props['t'] }): React.JSX.Element {
  return (
    <View style={styles.historyStatus}>
      {props.query.historyError ? (
        <>
          <Text style={styles.statusText}>{props.t('chat.history.error')}</Text>
          <Button label={props.t('chat.history.retry')} onPress={props.onLoadOlder} size={'sm'} variant={'secondary'} />
        </>
      ) : (
        <Text style={styles.statusText}>
          {props.t(
            props.query.isLoadingOlder
              ? 'chat.history.loading'
              : props.query.hasOlder
                ? 'chat.history.more'
                : 'chat.history.start',
          )}
        </Text>
      )}
    </View>
  );
}

function ChatMessagesList(props: { data: ChatTimelineItem[]; locale: string; t: Props['t'] }): React.JSX.Element {
  const labels = { today: props.t('chat.history.today'), yesterday: props.t('chat.history.yesterday') };
  return (
    <>
      {props.data.map((item, index) => {
        const dayKey = chatMessageDayKey(item.createdAt);
        const previousItem = index > 0 ? props.data[index - 1] : undefined;
        const previousDayKey = previousItem ? chatMessageDayKey(previousItem.createdAt) : '';
        const showDaySeparator = Boolean(dayKey) && (index === 0 || previousDayKey !== dayKey);
        const dayLabel = showDaySeparator ? formatChatDayLabel(item.createdAt, props.locale, labels) : '';
        return (
          <React.Fragment key={item.id}>
            {showDaySeparator && dayLabel ? (
              <View nativeID={`chat-day-${dayKey}`} style={styles.datePill}>
                <Text style={styles.datePillText}>{dayLabel}</Text>
              </View>
            ) : null}
            <View nativeID={`chat-message-${item.id}`}>
              {item.kind === 'message' ? (
                <ChatMessageBubble message={item.message} />
              ) : (
                <ChatNoticeGroup messages={item.messages} />
              )}
            </View>
          </React.Fragment>
        );
      })}
    </>
  );
}

function FloatingDayPill(props: { label: string; visible: boolean }): React.JSX.Element | null {
  if (!props.label) return null;
  return (
    <View
      pointerEvents={'none'}
      style={[styles.floatingDateWrap, props.visible ? styles.floatingDateVisible : styles.floatingDateHidden]}
    >
      <View style={styles.floatingDatePill}>
        <Text style={styles.datePillText}>{props.label}</Text>
      </View>
    </View>
  );
}

function useFloatingChatDay(data: ChatTimelineItem[], locale: string, t: Props['t']) {
  const createdAtById = useMemo(() => new Map(data.map((item) => [item.id, item.createdAt])), [data]);
  const [visibleDay, setVisibleDay] = useState<VisibleChatDay | null>(null);
  const [scrollActive, setScrollActive] = useState(false);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearFadeTimer = useCallback(() => {
    if (fadeTimer.current) {
      clearTimeout(fadeTimer.current);
      fadeTimer.current = null;
    }
  }, []);
  useEffect(() => () => clearFadeTimer(), [clearFadeTimer]);
  const syncVisibleDay = useCallback(
    (viewport: HTMLElement, fromScroll: boolean) => {
      const next = resolveVisibleChatDay(viewport, createdAtById);
      setVisibleDay((prev) =>
        prev?.dayKey === next?.dayKey && prev?.createdAt === next?.createdAt && prev?.hideFloating === next?.hideFloating
          ? prev
          : next,
      );
      if (!fromScroll) return;
      clearFadeTimer();
      if (!next || next.hideFloating) {
        setScrollActive(false);
        return;
      }
      setScrollActive(true);
      fadeTimer.current = setTimeout(() => {
        fadeTimer.current = null;
        setScrollActive(false);
      }, FLOATING_DAY_FADE_MS);
    },
    [clearFadeTimer, createdAtById],
  );
  const label = visibleDay
    ? formatChatDayLabel(visibleDay.createdAt, locale, {
        today: t('chat.history.today'),
        yesterday: t('chat.history.yesterday'),
      })
    : '';
  return { label, syncVisibleDay, visible: Boolean(label) && !visibleDay?.hideFloating && scrollActive };
}

function useChatReading(
  scroll: React.RefObject<ScrollView | null>,
  props: Props,
  timeline: ChatTimelineItem[],
  syncVisibleDay: (viewport: HTMLElement, fromScroll: boolean) => void,
) {
  const previous = useRef(timeline.slice(0, 0));
  const initial = useRef(true);
  const following = useRef(true);
  const anchor = useRef<ChatAnchor>(null);
  const sent = useRef(props.sentVersion);
  const loading = useRef(false);
  const unseen = useRef(new Set<string>());
  const [unread, setUnread] = useState(0);
  const node = () => scroll.current?.getScrollableNode() as HTMLElement | undefined;
  const scrollToEnd = () => {
    const viewport = node();
    if (!viewport) return;
    following.current = true;
    viewport.scrollTop = viewport.scrollHeight;
    unseen.current.clear();
    setUnread(0);
    anchor.current = captureChatAnchor(viewport);
  };
  useLayoutEffect(() => {
    const viewport = node();
    if (!viewport) return;
    viewport.style.overflowAnchor = 'none';
    const own = sent.current !== props.sentVersion;
    if (initial.current || following.current || own) scrollToEnd();
    else {
      for (const id of newChatMessageIds(previous.current, timeline)) unseen.current.add(id);
      setUnread(unseen.current.size);
      restoreChatAnchor(viewport, anchor.current);
    }
    initial.current = false;
    sent.current = props.sentVersion;
    previous.current = timeline;
    anchor.current = captureChatAnchor(viewport);
    syncVisibleDay(viewport, false);
  }, [props.sentVersion, syncVisibleDay, timeline]);
  const loadOlder = async () => {
    if (loading.current || props.query.isLoadingOlder || !props.query.hasOlder) return;
    const viewport = node();
    if (viewport) anchor.current = captureChatAnchor(viewport);
    loading.current = true;
    try {
      await props.query.loadOlder();
    } finally {
      loading.current = false;
    }
  };
  const onScroll = () => {
    const viewport = node();
    if (!viewport) return;
    following.current = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop <= 96;
    anchor.current = captureChatAnchor(viewport);
    syncVisibleDay(viewport, true);
    if (following.current) {
      unseen.current.clear();
      setUnread(0);
    }
    if (!initial.current && viewport.scrollTop <= 120 && !props.query.historyError) void loadOlder();
  };
  const onResize = () => {
    const viewport = node();
    if (!viewport) return;
    if (following.current) scrollToEnd();
    else restoreChatAnchor(viewport, anchor.current);
  };
  return { unread, scrollToEnd, loadOlder, onScroll, onResize };
}

const styles = StyleSheet.create({
  datePill: {
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    marginVertical: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  datePillText: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    fontWeight: '600',
  },
  floatingDateHidden: { opacity: 0 },
  floatingDatePill: {
    ...shadow.sm,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  floatingDateVisible: { opacity: 1 },
  floatingDateWrap: {
    alignItems: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: space.sm,
    // @ts-expect-error web-only
    transitionDuration: '200ms',
    transitionProperty: 'opacity',
    zIndex: 10,
  },
  viewportShell: { position: 'relative', width: '100%' },
  viewport: { backgroundColor: colors.background, height: 420, maxHeight: 520, minHeight: 260, width: '100%' },
  messages: { flexGrow: 1, gap: space.sm, padding: space.md, width: '100%' },
  historyStatus: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  status: { padding: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  statusText: { color: colors.textMuted, fontSize: fontSize.xs },
});
