import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { SessionItem } from '../../../../data/hooks/useTodaySession';
import { ActiveDayCardDeck, buildActiveDayCardEntries, resolveActiveCardActionMode } from '../ActiveDayCardDeck';

const primaryButtons: Array<{ label: string; onPress?: () => void; variant?: string }> = [];
const editLinks: Array<{ onPress?: () => void; testID?: string }> = [];
const deckDots: Array<{ checked?: boolean; testID?: string }> = [];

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
    Pressable: (props: {
      accessibilityState?: { checked?: boolean };
      children?: React.ReactNode;
      onPress?: () => void;
      testID?: string;
    }) => {
      if (props.testID === 'active-day-card-edit-link') editLinks.push({ onPress: props.onPress, testID: props.testID });
      if (props.testID?.startsWith('card-deck-dot-')) {
        deckDots.push({ checked: props.accessibilityState?.checked, testID: props.testID });
      }
      return react.createElement('button', { 'data-testid': props.testID }, props.children);
    },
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
      accentText: '#1d4ed8',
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
    PrimaryButton: ({ label, onPress, variant }: { label: string; onPress?: () => void; variant?: string }) => {
      primaryButtons.push({ label, onPress, variant });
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
  primaryButtons.length = 0;
  editLinks.length = 0;
  deckDots.length = 0;
});

describe('resolveActiveCardActionMode', () => {
  it('assigns single, group-start only on index 0, and group-member on later cards', () => {
    expect(
      resolveActiveCardActionMode({
        blockType: 'single',
        canRunGroup: false,
        complete: false,
        finished: false,
        groupIndex: 0,
        hasLoggedSets: false,
      }),
    ).toEqual({ kind: 'single' });
    expect(
      resolveActiveCardActionMode({
        blockType: 'circuit',
        canRunGroup: true,
        complete: false,
        finished: false,
        groupIndex: 0,
        hasLoggedSets: false,
      }),
    ).toEqual({ kind: 'group-start', showEditLink: false });
    expect(
      resolveActiveCardActionMode({
        blockType: 'superset',
        canRunGroup: true,
        complete: false,
        finished: false,
        groupIndex: 1,
        hasLoggedSets: true,
      }),
    ).toEqual({ kind: 'group-member', showEditLink: true });
    expect(
      resolveActiveCardActionMode({
        blockType: 'circuit',
        canRunGroup: true,
        complete: true,
        finished: true,
        groupIndex: 0,
        hasLoggedSets: true,
      }),
    ).toEqual({ kind: 'single' });
  });
});

describe('ActiveDayCardDeck', () => {
  it('shows group start/continue only on first card without competing open exercise CTA', () => {
    const single = makeItem({ id: 'ex-1', displayName: 'Elíptica', youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ' });
    const c1 = makeItem({
      id: 'c-1',
      displayName: 'Sentadilla',
      groupId: 'c-grp',
      groupType: 'CIRCUIT',
      logs: [{ sessionItemId: 'c-1', setIndex: 1, repsDone: 10, weightDoneKg: 60 }] as never,
    });
    const c2 = makeItem({ id: 'c-2', displayName: 'Remo', groupId: 'c-grp', groupType: 'CIRCUIT' });
    const c3 = makeItem({ id: 'c-3', displayName: 'Plancha', groupId: 'c-grp', groupType: 'CIRCUIT' });
    const ss1 = makeItem({ id: 'ss-1', displayName: 'Curl bíceps', groupId: 'ss-grp', groupType: 'SUPERSET' });
    const ss2 = makeItem({ id: 'ss-2', displayName: 'Fondos', groupId: 'ss-grp', groupType: 'SUPERSET' });
    const onSelect = jest.fn();
    const onRunBlock = jest.fn();

    expect(buildActiveDayCardEntries([single, c1, c2, c3, ss1, ss2])).toHaveLength(6);

    const html = renderToStaticMarkup(
      React.createElement(ActiveDayCardDeck, {
        exercises: [single, c1, c2, c3, ss1, ss2],
        finished: false,
        onRunBlock,
        onSelectExercise: onSelect,
      }),
    );

    expect(html.match(/mobile\.client\.cardView\.openExercise/g)).toHaveLength(1);
    expect(html.match(/mobile\.client\.circuit\.continue\.circuit/g)).toHaveLength(1);
    expect(html.match(/mobile\.client\.circuit\.start\.superset/g)).toHaveLength(1);
    expect(html.match(/mobile\.client\.cardView\.partOfCircuit/g)).toHaveLength(2);
    expect(html.match(/mobile\.client\.cardView\.partOfSuperset/g)).toHaveLength(1);
    expect(editLinks).toHaveLength(1);

    primaryButtons[0]?.onPress?.();
    expect(onSelect).toHaveBeenCalledWith(single, [single]);
    primaryButtons[1]?.onPress?.();
    expect(onRunBlock).toHaveBeenCalledWith([c1, c2, c3]);
    primaryButtons[2]?.onPress?.();
    expect(onRunBlock).toHaveBeenCalledWith([ss1, ss2]);
    editLinks[0]?.onPress?.();
    expect(onSelect).toHaveBeenCalledWith(c1, [c1, c2, c3]);
  });

  it('uses view CTA on every card when session is finished', () => {
    const ss1 = makeItem({ id: 'ss-1', displayName: 'Curl', groupId: 'ss', groupType: 'SUPERSET' });
    const ss2 = makeItem({ id: 'ss-2', displayName: 'Tríceps', groupId: 'ss', groupType: 'SUPERSET' });

    const html = renderToStaticMarkup(
      React.createElement(ActiveDayCardDeck, {
        exercises: [ss1, ss2],
        finished: true,
        onRunBlock: jest.fn(),
        onSelectExercise: jest.fn(),
      }),
    );

    expect(html.match(/mobile\.client\.exercise\.view/g)).toHaveLength(2);
    expect(html).not.toContain('mobile.client.circuit.');
  });

  it('paints a dot green only after the exercise is explicitly finished', () => {
    const partial = makeItem({
      id: 'partial',
      logs: [{ sessionItemId: 'partial', setIndex: 1, repsDone: 8, weightDoneKg: 40 }] as never,
    });
    const logged = makeItem({
      id: 'logged',
      logs: [1, 2, 3].map((setIndex) => ({
        sessionItemId: 'logged',
        setIndex,
        repsDone: 8,
        weightDoneKg: 40,
      })) as never,
    });
    const finished = makeItem({ id: 'finished' });
    const ordered = makeItem({ completionOrder: 1, id: 'ordered' });

    renderToStaticMarkup(
      React.createElement(ActiveDayCardDeck, {
        exercises: [partial, logged, finished, ordered],
        finished: false,
        finishedExerciseIds: new Set(['finished']),
        onSelectExercise: jest.fn(),
      }),
    );

    expect(deckDots.map((dot) => dot.checked)).toEqual([false, false, true, true]);
  });
});
