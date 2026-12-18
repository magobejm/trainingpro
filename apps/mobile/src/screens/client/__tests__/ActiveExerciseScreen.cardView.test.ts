import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { SessionItem } from '../../../data/hooks/useTodaySession';
import { ActiveExerciseScreen } from '../ActiveExerciseScreen';
import { loggedDraft } from '../active-exercise.save';

const mockPrefs = { cardView: false, distanceUnit: 'km' as const, weightUnit: 'kg' as const };
jest.mock('../../../store/client-preferences.store', () => ({
  getActiveUnits: () => ({ distanceUnit: mockPrefs.distanceUnit, weightUnit: mockPrefs.weightUnit }),
  useClientPreferencesStore: (selector: (s: typeof mockPrefs) => unknown) => selector(mockPrefs),
  useUnitPreferences: () => ({ distanceUnit: mockPrefs.distanceUnit, weightUnit: mockPrefs.weightUnit }),
}));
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
    KeyboardAvoidingView: element,
    Modal: ({ children, visible }: { children: React.ReactNode; visible: boolean }) => (visible ? children : null),
    Platform: { OS: 'web' },
    Pressable: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
      react.createElement('button', { 'data-testid': testID }, children),
    ScrollView: element,
    StyleSheet: { create: (styles: unknown) => styles },
    Switch: element,
    Text: element,
    TextInput: (props: { value?: string }) => react.createElement('input', { readOnly: true, value: props.value }),
    View: element,
    useWindowDimensions: () => ({ height: 800, width: 390 }),
  };
});
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../active-exercise.draft', () => ({
  useActiveSetDraft: (entry: SessionItem) => ({
    drafts: Object.fromEntries([1, 2, 3].map((index) => [index, loggedDraft(entry, index)])),
    replaceSet: jest.fn(),
    romSet: null,
    saveRom: jest.fn(),
    setCount: 3,
    setRomSet: jest.fn(),
    updateField: jest.fn(),
  }),
}));
jest.mock('../../../data/hooks/useTodaySession', () => {
  const actual = jest.requireActual<typeof import('../../../data/hooks/useTodaySession')>(
    '../../../data/hooks/useTodaySession',
  );
  return { ...actual, useExerciseHistoryQuery: () => ({ data: [] }) };
});
jest.mock('../active-exercise.session', () => ({
  useActiveSetSave: () => ({
    busy: false,
    failedSets: new Set<number>(),
    finishExercise: jest.fn(),
    finishing: false,
    restSeconds: { current: {} },
    run: jest.fn(),
    savingSet: null,
  }),
}));
jest.mock('../../../features/timers/useRestCountdown', () => ({ useRestCountdown: () => 45 }));
jest.mock('../../../shell/client/feedback', () => ({ showToast: jest.fn() }));
jest.mock('../../../components/BlurredImageFrame', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    BlurredImageFrame: ({ imageUri }: { imageUri: string }) =>
      react.createElement('img', { 'data-testid': 'blurred-image', src: imageUri }),
  };
});
jest.mock('../../../components/YouTubeVideoModal', () => ({ YouTubeVideoModal: () => null }));
jest.mock('../CircularCountdown', () => ({ CircularCountdown: () => null }));
jest.mock('../ExerciseCommentModal', () => ({ ExerciseCommentModal: () => null }));
jest.mock('../PreviousDaysOverlay', () => ({ PreviousDaysOverlay: () => null }));
jest.mock('../RestTimerOverlay', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    RestTimerOverlay: ({ visible }: { visible: boolean }) =>
      visible ? react.createElement('div', { 'data-testid': 'rest-timer-overlay' }) : null,
  };
});
jest.mock('../RomScaleModal', () => ({ RomScaleModal: () => null }));
jest.mock('../WorkoutGuideContext', () => ({ useWorkoutGuide: () => ({ recordSaved: jest.fn() }) }));
jest.mock('../WorkoutGuideCard', () => ({ WorkoutGuideCard: () => null }));

const item = {
  coachInstructions: null,
  displayName: 'Dominadas',
  groupId: null,
  groupType: null,
  id: 'ex-1',
  lockedFields: [],
  logs: [],
  mediaUrl: null,
  notes: null,
  plannedSets: [],
  restSeconds: 90,
  setsPlanned: 3,
  type: 'strength',
  youtubeUrl: null,
} as unknown as SessionItem;

function renderScreen(readOnly = false) {
  return renderToStaticMarkup(
    React.createElement(ActiveExerciseScreen, {
      completedRestKeys: [],
      exerciseGroup: [item],
      guideContext: 'Día 1',
      guideEditable: !readOnly,
      guideSync: { conflictsCount: 0, pendingCount: 0 },
      item,
      onAdjustRest: jest.fn(),
      onClose: jest.fn(),
      onCollapseRest: jest.fn(),
      onExpandRest: jest.fn(),
      onFinishExercise: jest.fn(),
      onLogInterval: jest.fn(),
      onLogIsometricSet: jest.fn(),
      onLogMobilitySet: jest.fn(),
      onLogPlioSet: jest.fn(),
      onLogSet: jest.fn(),
      onLogSport: jest.fn(),
      onNavigateExercise: jest.fn(),
      onRestFinish: jest.fn(),
      onShiftRest: jest.fn(),
      onStartRest: jest.fn(),
      readOnly,
      restState: { endAt: Date.now() + 45_000, expanded: true, lastSeenAt: Date.now(), seconds: 90, setKey: 'ex-1:1' },
      sessionId: 'session-1',
      visible: true,
    }),
  );
}

afterEach(() => {
  mockPrefs.cardView = false;
});

describe('ActiveExerciseScreen cardView toggle', () => {
  it('keeps stacked set list when cardView is false', () => {
    mockPrefs.cardView = false;
    const html = renderScreen();
    expect(html).not.toContain('data-testid="active-exercise-set-deck"');
    expect(html).toContain('client.today.set 1');
    expect(html).toContain('client.today.set 2');
    expect(html).toContain('client.today.set 3');
  });

  it('renders set card deck, static no-video media, finish exercise, and rest overlay when cardView is true', () => {
    mockPrefs.cardView = true;
    const html = renderScreen(false);
    expect(html).toContain('data-testid="active-exercise-set-deck"');
    expect(html).toContain('data-testid="blurred-image"');
    expect(html).toContain('data-testid="exercise-card-media-no-video"');
    expect(html).toContain('mobile.client.session.finishExercise');
    expect(html).toContain('data-testid="rest-timer-overlay"');
  });
});
