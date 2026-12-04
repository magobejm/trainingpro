import { useEffect, useRef, type RefObject } from 'react';
import { Keyboard, UIManager, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView } from 'react-native';
import { scrollDeltaToReveal } from './scroll-delta';

export function revealFocusedField(
  scroll: ScrollView | null,
  node: number,
  offsetY: number,
  viewportHeight: number,
): void {
  if (!scroll || !node || viewportHeight <= 0) return;
  const inner = scroll.getInnerViewNode();
  if (typeof inner !== 'number') return;
  UIManager.measureLayout(
    node,
    inner,
    () => undefined,
    (_x, y, _width, height) => {
      const delta = scrollDeltaToReveal(y, height, offsetY, viewportHeight);
      if (Math.abs(delta) < 1) return;
      scroll.scrollTo({ animated: true, y: Math.max(0, offsetY + delta) });
    },
  );
}

export function useFieldScroll(): {
  onFocus: (node: number) => void;
  onLayout: (event: { nativeEvent: { layout: { height: number } } }) => void;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  scrollRef: RefObject<ScrollView | null>;
} {
  const scrollRef = useRef<ScrollView>(null);
  const scrollOffsetY = useRef(0);
  const viewportHeight = useRef(0);
  const focusedNode = useRef<number | null>(null);
  const revealFocused = (node: number) => {
    revealFocusedField(scrollRef.current, node, scrollOffsetY.current, viewportHeight.current);
  };
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      if (focusedNode.current) revealFocused(focusedNode.current);
    });
    return () => subscription.remove();
  }, []);
  return {
    onFocus: (node) => {
      focusedNode.current = node;
      revealFocused(node);
    },
    onLayout: (event) => {
      viewportHeight.current = event.nativeEvent.layout.height;
    },
    onScroll: (event) => {
      scrollOffsetY.current = event.nativeEvent.contentOffset.y;
    },
    scrollRef,
  };
}
