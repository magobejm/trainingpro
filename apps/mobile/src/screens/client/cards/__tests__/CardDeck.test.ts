import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CardDeck, computeCardDeckIndex, computeCardWidth } from '../CardDeck';

const flatListCalls: Array<{
  data: unknown[];
  snapToInterval: number;
}> = [];
const dotPressables: Array<{ checked?: boolean; onPress?: () => void; selected?: boolean; testID?: string }> = [];

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({ children }: { children?: React.ReactNode }) => react.createElement('div', null, children);
  return {
    FlatList: (props: {
      data: unknown[];
      keyExtractor: (item: unknown, index: number) => string;
      renderItem: (info: { index: number; item: unknown }) => React.ReactNode;
      snapToInterval: number;
    }) => {
      flatListCalls.push({ data: props.data, snapToInterval: props.snapToInterval });
      return react.createElement(
        'div',
        null,
        props.data.map((item, index) =>
          react.createElement('div', { key: props.keyExtractor(item, index) }, props.renderItem({ index, item })),
        ),
      );
    },
    Pressable: (props: {
      accessibilityState?: { checked?: boolean; selected?: boolean };
      children?: React.ReactNode;
      onPress?: () => void;
      testID?: string;
    }) => {
      dotPressables.push({
        checked: props.accessibilityState?.checked,
        onPress: props.onPress,
        selected: props.accessibilityState?.selected,
        testID: props.testID,
      });
      return react.createElement('button', { 'data-testid': props.testID }, props.children);
    },
    StyleSheet: { create: (styles: unknown) => styles },
    Text: element,
    View: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
      react.createElement('div', { 'data-testid': testID }, children),
    useWindowDimensions: () => ({ height: 800, width: 390 }),
  };
});
jest.mock('../../../../theme/theme', () => ({
  useThemedStyles: (factory: (theme: Record<string, unknown>) => unknown) =>
    factory({ accent: '#2563eb', borderStrong: '#bfdbfe', emerald: '#10b981', radiusFull: 999, textMuted: '#475569' }),
}));

beforeEach(() => {
  flatListCalls.length = 0;
  dotPressables.length = 0;
});

describe('CardDeck math helpers', () => {
  it('leaves peek space when multiple cards exist and uses full width for single card', () => {
    expect(computeCardWidth(360, 3, 28)).toBe(332);
    expect(computeCardWidth(360, 1, 28)).toBe(360);
    expect(computeCardWidth(100, 3, 28)).toBe(220);
  });

  it('clamps active card index within bounds from scroll offset', () => {
    expect(computeCardDeckIndex(0, 344, 3)).toBe(0);
    expect(computeCardDeckIndex(344, 344, 3)).toBe(1);
    expect(computeCardDeckIndex(700, 344, 3)).toBe(2);
    expect(computeCardDeckIndex(5000, 344, 3)).toBe(2);
    expect(computeCardDeckIndex(-50, 344, 3)).toBe(0);
  });
});

describe('CardDeck component', () => {
  it('renders counter, dots, horizontal snap list, and items', () => {
    const html = renderToStaticMarkup(
      React.createElement(CardDeck<string>, {
        data: ['Alpha', 'Beta', 'Gamma'],
        keyExtractor: (item) => item,
        renderItem: (item) => React.createElement('span', null, item),
        testID: 'test-deck',
      }),
    );

    expect(html).toContain('1 / 3');
    expect(html).toContain('Alpha');
    expect(html).toContain('Beta');
    expect(html).toContain('Gamma');
    expect(dotPressables).toHaveLength(3);
    expect(dotPressables[0]?.selected).toBe(true);
    expect(dotPressables[1]?.selected).toBe(false);
    expect(dotPressables.every((dot) => dot.checked === false)).toBe(true);
    expect(flatListCalls[0]?.snapToInterval).toBeGreaterThan(220);
  });

  it('marks completed exercise dots without changing the active one', () => {
    renderToStaticMarkup(
      React.createElement(CardDeck<string>, {
        data: ['Alpha', 'Beta', 'Gamma'],
        isItemComplete: (item) => item === 'Beta',
        keyExtractor: (item) => item,
        renderItem: (item) => React.createElement('span', null, item),
      }),
    );

    expect(dotPressables.map((dot) => dot.checked)).toEqual([false, true, false]);
    expect(dotPressables[0]?.selected).toBe(true);
    expect(dotPressables[1]?.selected).toBe(false);
  });

  it('returns null when data is empty', () => {
    const html = renderToStaticMarkup(
      React.createElement(CardDeck<string>, {
        data: [],
        keyExtractor: (item) => item,
        renderItem: (item) => React.createElement('span', null, item),
      }),
    );
    expect(html).toBe('');
  });
});
