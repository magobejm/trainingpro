import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useThemedStyles, type MobileTheme } from '../../../theme/theme';

const DEFAULT_GAP = 12;
const DEFAULT_PEEK = 28;
const MIN_CARD_WIDTH = 220;

export type CardDeckProps<T> = {
  currentIndex?: number;
  data: readonly T[];
  gap?: number;
  isItemComplete?: (item: T, index: number) => boolean;
  keyExtractor: (item: T, index: number) => string;
  onIndexChange?: (index: number) => void;
  peek?: number;
  renderItem: (item: T, index: number, cardWidth: number) => React.ReactNode;
  testID?: string;
};

export function computeCardWidth(containerWidth: number, count: number, peek = DEFAULT_PEEK): number {
  if (containerWidth <= 0) return MIN_CARD_WIDTH;
  if (count <= 1) return Math.max(containerWidth, MIN_CARD_WIDTH);
  return Math.max(containerWidth - peek, MIN_CARD_WIDTH);
}

export function computeCardDeckIndex(offsetX: number, step: number, count: number): number {
  if (count <= 1 || step <= 0 || !Number.isFinite(offsetX)) return 0;
  const raw = Math.round(offsetX / step);
  return Math.max(0, Math.min(count - 1, raw));
}

export function CardDeck<T>(props: CardDeckProps<T>): React.JSX.Element | null {
  const styles = useThemedStyles(createStyles);
  const windowWidth = useWindowDimensions().width;
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const [internalIndex, setInternalIndex] = useState(props.currentIndex ?? 0);
  const listRef = useRef<FlatList<T>>(null);
  const gap = props.gap ?? DEFAULT_GAP;
  const peek = props.peek ?? DEFAULT_PEEK;
  const count = props.data.length;
  const activeIndex = clampIndex(props.currentIndex ?? internalIndex, count);
  const baseWidth = measuredWidth > 0 ? measuredWidth : Math.max(windowWidth - 40, MIN_CARD_WIDTH);
  const cardWidth = computeCardWidth(baseWidth, count, peek);
  const step = cardWidth + gap;

  const updateIndex = useCallback(
    (next: number) => {
      const clamped = clampIndex(next, count);
      setInternalIndex(clamped);
      props.onIndexChange?.(clamped);
    },
    [count, props],
  );

  useEffect(() => {
    if (props.currentIndex === undefined || count === 0) return;
    const clamped = clampIndex(props.currentIndex, count);
    setInternalIndex(clamped);
    listRef.current?.scrollToOffset({ animated: true, offset: clamped * step });
  }, [count, props.currentIndex, step]);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = Math.floor(event.nativeEvent.layout.width);
    if (nextWidth > 0) setMeasuredWidth(nextWidth);
  }, []);

  const handleScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      updateIndex(computeCardDeckIndex(event.nativeEvent.contentOffset.x, step, count));
    },
    [count, step, updateIndex],
  );

  const selectDot = useCallback(
    (index: number) => {
      listRef.current?.scrollToOffset({ animated: true, offset: index * step });
      updateIndex(index);
    },
    [step, updateIndex],
  );

  if (count === 0) return null;

  return (
    <View onLayout={handleLayout} style={styles.container} testID={props.testID}>
      <DeckPagination
        activeIndex={activeIndex}
        completed={props.data.map((item, index) => props.isItemComplete?.(item, index) === true)}
        count={count}
        onSelect={selectDot}
      />
      <FlatList
        contentContainerStyle={styles.listContent}
        data={props.data as T[]}
        decelerationRate={'fast'}
        horizontal
        ItemSeparatorComponent={() => <View style={{ width: gap }} />}
        keyExtractor={props.keyExtractor}
        onMomentumScrollEnd={handleScrollEnd}
        ref={listRef}
        renderItem={({ item, index }) => (
          <View style={{ width: cardWidth }}>{props.renderItem(item, index, cardWidth)}</View>
        )}
        showsHorizontalScrollIndicator={false}
        snapToAlignment={'start'}
        snapToInterval={step}
      />
    </View>
  );
}

type DeckPaginationProps = {
  activeIndex: number;
  completed: readonly boolean[];
  count: number;
  onSelect: (index: number) => void;
};

function DeckPagination(props: DeckPaginationProps): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.headerRow}>
      <View style={styles.dotsRow}>
        {Array.from({ length: props.count }, (_, index) => {
          const active = index === props.activeIndex;
          const complete = props.completed[index] === true;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ checked: complete, selected: active }}
              key={index}
              onPress={() => props.onSelect(index)}
              style={[
                styles.dot,
                complete && styles.dotComplete,
                active && (complete ? styles.dotActiveComplete : styles.dotActive),
              ]}
              testID={`card-deck-dot-${index}`}
            />
          );
        })}
      </View>
      <Text style={styles.counter} testID="card-deck-counter">
        {`${props.activeIndex + 1} / ${props.count}`}
      </Text>
    </View>
  );
}

function clampIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return Math.max(0, Math.min(count - 1, index));
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    container: { gap: 10, width: '100%' },
    counter: { color: t.textMuted, fontSize: 13, fontWeight: '700' },
    dot: {
      backgroundColor: t.borderStrong,
      borderRadius: t.radiusFull,
      height: 8,
      width: 8,
    },
    dotActive: {
      backgroundColor: t.accent,
      width: 20,
    },
    dotActiveComplete: {
      backgroundColor: t.emerald,
      width: 20,
    },
    dotComplete: {
      backgroundColor: t.emerald,
    },
    dotsRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
    headerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: 2,
    },
    listContent: { paddingRight: 16 },
  });
}
