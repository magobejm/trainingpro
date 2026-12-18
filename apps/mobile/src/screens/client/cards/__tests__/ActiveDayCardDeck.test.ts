import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { SessionItem } from '../../../../data/hooks/useTodaySession';
import { ActiveDayCardDeck, buildActiveDayCardEntries } from '../ActiveDayCardDeck';

const pressedButtons: Array<{ label: string; onPress?: () => void }> = [];

function textOf(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return '';
}

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    react.createElement('div', { 'data-testid': testID }, children);
  return {
    FlatList: (props: {
      data: unknown[];
      keyExtractor: (item: unknown, index: number) => string;
      renderItem: (info: { index: number; item: unknown }) => React.ReactNode;
    }) =>
      react.createElement(
        'div',
        null,
        props.data.map((item, index) =>
          react.createElement('div', { key: props.keyExtractor(item, index) }, props.renderItem({ index, item })),
        ),
      ),
    Pressable: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
      react.createElement('button', { 'data-testid': testID }, children),
    StyleSheet: { create: (styles: unknown) => styles },
    Text: element,
    View: element,
    useWindowDimensions: () => ({ height: 800, width: 390 }),
  };
});
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params && 'done' in params && 'total' in params ? `${key}:${params.done}/${params.total}` : key,
  }),
}));
jest.mock('../../../../theme/theme', () => ({
  useThemedStyles: (factory: (theme: Record<string, unknown>) => unknown) =>
    factory({
      accent: '#2563eb',
      accentDark: '#1d4ed8',
      accentSoft: '#dbeafe',
      bgCard: '#ffffff',
      bgNavy: '#0f172a',
      bgSoft: '#f8fafc',
      border: '#e2e8f0',
      borderStrong: '#bfdbfe',
      emerald: '#10b981',
      emeraldSoft: '#d1fae5',
      radius2xl: 20,
      radiusFull: 999,
      radiusXl: 16,
      success: '#047857',
      textMuted: '#64748b',
      textOnNavy: '#ffffff',
      textStrong: '#0f172a',
    }),
}));
jest.mock('../../../../theme/primitives', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    PrimaryButton: ({ label, onPress }: { label: string; onPress?: () => void }) => {
      pressedButtons.push({ label, onPress });
      return react.createElement('button', null, textOf(label));
    },
  };
});
jest.mock('../../../../components/BlurredImageFrame', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    BlurredImageFrame: ({ imageUri }: { imageUri: string }) =>
      react.createElement('img', { 'data-testid': 'blurred-image', src: imageUri }),
  };
});
jest.mock('../../../../components/YouTubeVideoModal', () => ({ YouTubeVideoModal: () => null }));
jest.mock('../../ExerciseOrderBadge', () => ({ ExerciseOrderBadge: () => null }));

function makeItem(overrides: Partial<SessionItem> & { id: string }): SessionItem {
  return {
    coachInstructions: null,
    completionOrder: null,
    displayName: 'Press banca',
    groupId: null,
    groupType: null,
    lockedFields: [],
    logs: [],
    mediaUrl: '/assets/bench.jpg',
    notes: null,
    plannedSets: [],
    repsMax: 10,
    repsMin: 8,
    restSeconds: 90,
    setsPlanned: 3,
    sortOrder: 1,
    sourceExerciseId: null,
    targetRir: null,
    targetRpe: null,
    type: 'strength',
    weightRangeMaxKg: null,
    weightRangeMinKg: null,
    youtubeUrl: null,
    ...overrides,
  } as SessionItem;
}

beforeEach(() => {
  pressedButtons.length = 0;
});

describe('ActiveDayCardDeck', () => {
  it('renders exercise cards with media, progress, done pill, and group actions', () => {
    const single = makeItem({ id: 'ex-1', displayName: 'Sentadilla', youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ' });
    const ss1 = makeItem({
      id: 'ex-2',
      displayName: 'Curl bíceps',
      groupId: 'ss-1',
      groupType: 'SUPERSET',
      logs: [
        {
          effortRir: null,
          effortRpe: null,
          repsDone: 10,
          restSecondsDone: null,
          sessionItemId: 'ex-2',
          setIndex: 1,
          weightDoneKg: 20,
        },
      ] as never,
    });
    const ss2 = makeItem({
      id: 'ex-3',
      displayName: 'Extensión tríceps',
      groupId: 'ss-1',
      groupType: 'SUPERSET',
      setsPlanned: 1,
      logs: [
        {
          effortRir: null,
          effortRpe: null,
          repsDone: 12,
          restSecondsDone: null,
          sessionItemId: 'ex-3',
          setIndex: 1,
          weightDoneKg: 25,
        },
      ] as never,
    });
    const onSelect = jest.fn();
    const onRunBlock = jest.fn();

    expect(buildActiveDayCardEntries([single, ss1, ss2])).toHaveLength(3);

    const html = renderToStaticMarkup(
      React.createElement(ActiveDayCardDeck, {
        exercises: [single, ss1, ss2],
        finished: false,
        onRunBlock,
        onSelectExercise: onSelect,
      }),
    );

    expect(html).toContain('data-testid="active-day-deck"');
    expect(html).toContain('Sentadilla');
    expect(html).toContain('Curl bíceps');
    expect(html).toContain('mobile.client.cardView.setsProgress:0/3');
    expect(html).toContain('mobile.client.cardView.setsProgress:1/3');
    expect(html).toContain('mobile.client.cardView.setsProgress:1/1');
    expect(html).toContain('data-testid="active-day-card-done"');
    expect(html).toContain('mobile.client.session.superset · A1');
    expect(html.match(/data-testid="blurred-image"/g)).toHaveLength(3);
    expect(html).toContain('data-testid="exercise-card-media-trigger"');
    expect(html).toContain('data-testid="exercise-card-media-no-video"');

    pressedButtons[0]?.onPress?.();
    expect(onSelect).toHaveBeenCalledWith(single, [single]);
    pressedButtons.find((b) => b.label.startsWith('mobile.client.circuit.continue.superset'))?.onPress?.();
    expect(onRunBlock).toHaveBeenCalledWith([ss1, ss2]);
  });
});
