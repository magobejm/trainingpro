import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { SessionItem } from '../../../../data/hooks/useTodaySession';
import { loggedDraft } from '../../active-exercise.save';
import { ActiveExerciseSetDeck, initialActiveSetIndex, nextSetCardIndex } from '../ActiveExerciseSetDeck';

const mockSaveRun = jest.fn().mockResolvedValue(['synced']);
const capturedButtons: Array<{ accessibilityLabel?: string; onPress?: () => void }> = [];

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    react.createElement('div', { 'data-testid': testID }, children);
  return {
    ActivityIndicator: () => null,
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
    Modal: ({ children, visible }: { children?: React.ReactNode; visible?: boolean }) => (visible ? children : null),
    Platform: { OS: 'ios' },
    Pressable: (props: {
      accessibilityLabel?: string;
      children?: React.ReactNode;
      onPress?: () => void;
      testID?: string;
    }) => {
      capturedButtons.push({ accessibilityLabel: props.accessibilityLabel, onPress: props.onPress });
      return react.createElement('button', { 'data-testid': props.testID }, props.children);
    },
    StyleSheet: { create: (styles: unknown) => styles },
    Text: element,
    TextInput: (props: { value?: string }) => react.createElement('input', { readOnly: true, value: props.value }),
    View: element,
    useWindowDimensions: () => ({ height: 800, width: 390 }),
  };
});
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params && 'current' in params && 'total' in params ? `${key}:${params.current}/${params.total}` : key,
  }),
}));
jest.mock('../../../../theme/theme', () => ({
  useMobileTheme: () => ({ theme: { textMuted: '#64748b' } }),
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
      emeraldBg: '#059669',
      emeraldSoft: '#d1fae5',
      indigo: '#4338ca',
      indigoSoft: '#e0e7ff',
      radius2xl: 20,
      radiusFull: 999,
      radiusMd: 10,
      radiusSm: 6,
      radiusXl: 16,
      success: '#047857',
      text: '#334155',
      textMuted: '#64748b',
      textOnNavy: '#ffffff',
      textStrong: '#0f172a',
    }),
}));
jest.mock('../../../../components/BlurredImageFrame', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    BlurredImageFrame: ({ imageUri }: { imageUri: string }) =>
      react.createElement('img', { 'data-testid': 'blurred-image', src: imageUri }),
  };
});
jest.mock('../../../../components/YouTubeVideoModal', () => ({ YouTubeVideoModal: () => null }));
jest.mock('../../../../shell/client/feedback', () => ({ showToast: jest.fn() }));
jest.mock('../../CircularCountdown', () => ({ CircularCountdown: () => null }));
jest.mock('../../SetNoteModal', () => ({ SetNoteModal: () => null }));
jest.mock('../../../../health/use-heart-rate', () => ({ useHeartRateProposal: () => null }));

const baseItem = {
  coachInstructions: null,
  displayName: 'Press militar',
  groupId: null,
  groupType: null,
  id: 'ex-1',
  lockedFields: [],
  logs: [{ setIndex: 1, repsDone: 8, weightDoneKg: 50 }],
  mediaUrl: '/assets/ohp.jpg',
  notes: null,
  plannedSets: [
    { advancedTechnique: null, note: null, reps: 8, setIndex: 1, weightKg: 50 },
    { advancedTechnique: null, note: null, reps: 8, setIndex: 2, weightKg: 50 },
    { advancedTechnique: null, note: null, reps: 8, setIndex: 3, weightKg: 50 },
  ],
  repsMax: 8,
  repsMin: 8,
  restSeconds: 90,
  setsPlanned: 3,
  sortOrder: 1,
  sourceExerciseId: null,
  targetRir: null,
  targetRpe: null,
  type: 'strength',
  youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
} as unknown as SessionItem;

beforeEach(() => {
  mockSaveRun.mockClear();
  capturedButtons.length = 0;
});

describe('ActiveExerciseSetDeck helpers', () => {
  it('picks first unlogged set index and advances within bounds', () => {
    expect(initialActiveSetIndex(baseItem, 3)).toBe(1);
    expect(initialActiveSetIndex({ ...baseItem, logs: [] } as SessionItem, 3)).toBe(0);
    expect(
      initialActiveSetIndex({ ...baseItem, logs: [{ setIndex: 1 }, { setIndex: 2 }, { setIndex: 3 }] } as SessionItem, 3),
    ).toBe(0);
    expect(nextSetCardIndex(0, 3)).toBe(1);
    expect(nextSetCardIndex(2, 3)).toBe(2);
    expect(nextSetCardIndex(0, 1)).toBe(0);
  });
});

describe('ActiveExerciseSetDeck component', () => {
  it('renders media header, one card per set, and saves sets through active-exercise save flow', () => {
    const html = renderToStaticMarkup(
      React.createElement(ActiveExerciseSetDeck, {
        draft: {
          drafts: {
            1: loggedDraft(baseItem, 1),
            2: { ...loggedDraft(baseItem, 2), reps: '8', weight: '52.5' },
            3: loggedDraft(baseItem, 3),
          },
          replaceSet: jest.fn(),
          romSet: null,
          saveRom: jest.fn(),
          setCount: 3,
          setRomSet: jest.fn(),
          updateField: jest.fn(),
        },
        history: [],
        onFocus: jest.fn(),
        remaining: null,
        save: {
          busy: false,
          failedSets: new Set<number>(),
          finishExercise: jest.fn(),
          finishing: false,
          rememberRest: jest.fn(),
          restSeconds: { current: {} },
          run: mockSaveRun,
          savingSet: null,
        },
        screen: {
          completedRestKeys: [],
          exerciseGroup: [baseItem],
          item: baseItem,
          onExpandRest: jest.fn(),
          onStartRest: jest.fn(),
          restState: null,
        },
        t: ((key: string, params?: Record<string, unknown>) =>
          params && 'current' in params && 'total' in params ? `${key}:${params.current}/${params.total}` : key) as never,
      }),
    );

    expect(html).toContain('data-testid="active-exercise-set-deck"');
    expect(html).toContain('data-testid="blurred-image"');
    expect(html).toContain('data-testid="exercise-card-media-trigger"');
    expect(html).toContain('2 / 3');
    expect(html).toContain('mobile.client.cardView.setOf:1/3');
    expect(html).toContain('mobile.client.cardView.setOf:2/3');
    expect(html).toContain('mobile.client.cardView.setOf:3/3');

    const saveSet2 = capturedButtons.find((b) => b.accessibilityLabel === 'mobile.client.session.saveSet 2');
    expect(saveSet2).toBeDefined();
    saveSet2!.onPress!();
    expect(mockSaveRun).toHaveBeenCalledWith([2]);
  });
});
