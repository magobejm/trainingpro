import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ClientRoutineDay, SessionItem, SessionView } from '@trainerpro/shared';
import { RoutineDayScreen } from '../RoutineDayScreen';

const mockPrefs = { cardView: false, distanceUnit: 'km' as const, weightUnit: 'kg' as const };
jest.mock('../../../store/client-preferences.store', () => ({
  useClientPreferencesStore: (selector: (s: typeof mockPrefs) => unknown) => selector(mockPrefs),
  useUnitPreferences: () => ({ distanceUnit: mockPrefs.distanceUnit, weightUnit: mockPrefs.weightUnit }),
}));

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    react.createElement('div', { 'data-testid': testID }, children);
  return {
    ActivityIndicator: element,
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
    ScrollView: element,
    StyleSheet: { create: (styles: unknown) => styles },
    Text: element,
    View: element,
    useWindowDimensions: () => ({ height: 800, width: 390 }),
  };
});
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock(
  '@trainerpro/ui',
  () => {
    const react = jest.requireActual<typeof import('react')>('react');
    return {
      ClientRoutineDayContent: () => react.createElement('div', { 'data-testid': 'legacy-routine-content' }),
    };
  },
  { virtual: true },
);
jest.mock('../../../shell/client/client-shell.primitives', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    OverlayBackHeader: ({ rightAction }: { rightAction?: React.ReactNode }) =>
      react.createElement('header', null, rightAction),
  };
});
jest.mock('../../../shell/client/client-shell.styles', () => ({ useClientShellStyles: () => ({}) }));
jest.mock('../../../theme/theme', () => ({
  useMobileTheme: () => ({ theme: { accent: '#2563eb', accentText: '#1d4ed8' } }),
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
      indigo: '#4338ca',
      radius2xl: 20,
      radiusFull: 999,
      radiusMd: 10,
      radiusXl: 16,
      success: '#047857',
      text: '#334155',
      textMuted: '#64748b',
      textOnNavy: '#ffffff',
      textStrong: '#0f172a',
    }),
}));
jest.mock('../../../theme/primitives', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    PrimaryButton: ({ disabled, label }: { disabled?: boolean; label: string }) =>
      react.createElement('button', { 'data-disabled': disabled ? 'true' : 'false' }, label),
  };
});
jest.mock('../../../components/BlurredImageFrame', () => ({ BlurredImageFrame: () => null }));
jest.mock('../../../components/YouTubeVideoModal', () => ({ YouTubeVideoModal: () => null }));
jest.mock('../ClientRoutinePdfButton', () => ({ ClientRoutinePdfButton: () => null }));
jest.mock('../ExerciseCard', () => ({ ExerciseCard: () => null }));
jest.mock('../ExerciseOrderBadge', () => ({ ExerciseOrderBadge: () => null }));
jest.mock('../MiniRestTimer', () => ({ MiniRestTimer: () => null }));
jest.mock('../WorkoutWarmups', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    RoutineBlock: ({ children }: { children?: React.ReactNode }) =>
      react.createElement('div', { 'data-testid': 'routine-block' }, children),
    WorkoutSection: ({ children }: { children?: React.ReactNode }) => react.createElement('div', null, children),
    WorkoutWarmups: () => react.createElement('div', { 'data-testid': 'legacy-warmups' }),
    formatDayExerciseCount: (routine: number, warmup: number) => `${routine}:${warmup}`,
    warmupExerciseCount: () => 0,
  };
});
jest.mock('../circuit-rounds', () => ({
  buildRounds: () => [],
  canRunGroup: () => false,
  findOpenStep: () => null,
  hasStartedBlock: () => false,
  loggedResolver: () => () => false,
}));

const previewDay: ClientRoutineDay = {
  dayIndex: 1,
  exercises: [
    {
      coachInstructions: null,
      displayName: 'Peso muerto',
      groupId: null,
      groupType: null,
      id: 'ex-1',
      lockedFields: [],
      mediaUrl: null,
      notes: null,
      repsMax: 6,
      repsMin: 5,
      restSeconds: 120,
      sets: [{ advancedTechnique: null, note: null, reps: 5, setIndex: 0, weightKg: 120 }],
      setsPlanned: 3,
      sortOrder: 1,
      targetRir: null,
      targetRpe: null,
      type: 'strength',
      youtubeUrl: null,
    },
  ],
  id: 'day-1',
  notes: 'Técnica limpia',
  title: 'Día 1 - Tirón',
};

afterEach(() => {
  mockPrefs.cardView = false;
});

describe('RoutineDayScreen preview cardView toggle', () => {
  it('keeps legacy preview layout unchanged when cardView is false', () => {
    mockPrefs.cardView = false;
    const html = renderToStaticMarkup(
      React.createElement(RoutineDayScreen, {
        day: previewDay,
        mode: 'preview',
        onClose: jest.fn(),
        onStart: jest.fn(),
      }),
    );

    expect(html).toContain('data-testid="legacy-routine-content"');
    expect(html).not.toContain('data-testid="preview-routine-deck"');
    expect(html).toContain('mobile.client.day.startTraining');
  });

  it('renders card deck preview and preserves start/blocked/notice controls when cardView is true', () => {
    mockPrefs.cardView = true;
    const html = renderToStaticMarkup(
      React.createElement(RoutineDayScreen, {
        day: previewDay,
        mode: 'preview',
        notice: 'Día saltado en calendario',
        onClose: jest.fn(),
        onStart: jest.fn(),
        onUndoSkip: jest.fn(),
        startDisabled: true,
        startLabel: 'Día completado',
        undoLabel: 'Deshacer salto',
      }),
    );

    expect(html).toContain('data-testid="preview-routine-deck"');
    expect(html).not.toContain('data-testid="legacy-routine-content"');
    expect(html).toContain('Peso muerto');
    expect(html).toContain('Técnica limpia');
    expect(html).toContain('Día saltado en calendario');
    expect(html).toContain('Deshacer salto');
    expect(html).toContain('data-disabled="true"');
    expect(html).toContain('Día completado');
  });
});

const activeSessionItem: SessionItem = {
  coachInstructions: null,
  completionOrder: null,
  displayName: 'Sentadilla frontal',
  groupId: null,
  groupType: null,
  id: 'item-active-1',
  lockedFields: [],
  logs: [
    {
      effortRir: null,
      effortRpe: null,
      repsDone: 8,
      restSecondsDone: null,
      sessionItemId: 'item-active-1',
      setIndex: 1,
      weightDoneKg: 80,
    },
  ],
  mediaUrl: '/assets/front-squat.jpg',
  notes: null,
  plannedSets: [],
  repsMax: 8,
  repsMin: 6,
  restSeconds: 120,
  setsPlanned: 3,
  sortOrder: 1,
  sourceExerciseId: null,
  targetRir: null,
  targetRpe: null,
  type: 'strength',
  weightRangeMaxKg: null,
  weightRangeMinKg: null,
  youtubeUrl: null,
};

const activeSession: SessionView = {
  clientId: 'client-1',
  finishComment: null,
  finishedAt: null,
  id: 'session-1',
  isCompleted: false,
  isIncomplete: false,
  items: [activeSessionItem],
  postFatigue: null,
  postMood: null,
  postPain: null,
  preFatigue: null,
  preMotivation: null,
  preRecovery: null,
  sessionDate: '2026-12-18',
  sessionRpe: null,
  startMode: 'INTERACTIVE',
  startedAt: '2026-12-18T08:00:00Z',
  status: 'IN_PROGRESS',
  templateId: 'tpl-1',
  templateVersion: 1,
};

describe('RoutineDayScreen active cardView toggle', () => {
  it('keeps legacy exercise list in active mode when cardView is false', () => {
    mockPrefs.cardView = false;
    const html = renderToStaticMarkup(
      React.createElement(RoutineDayScreen, {
        dayTitle: 'Pierna',
        exercises: [activeSessionItem],
        mode: 'active',
        onClose: jest.fn(),
        onFinishDay: jest.fn(),
        onSelectExercise: jest.fn(),
        session: activeSession,
      }),
    );

    expect(html).toContain('Sentadilla frontal');
    expect(html).not.toContain('data-testid="active-day-deck"');
    expect(html).toContain('mobile.client.session.finishDay');
  });

  it('renders ActiveDayCardDeck in active mode when cardView is true', () => {
    mockPrefs.cardView = true;
    const html = renderToStaticMarkup(
      React.createElement(RoutineDayScreen, {
        dayTitle: 'Pierna',
        exercises: [activeSessionItem],
        mode: 'active',
        onClose: jest.fn(),
        onFinishDay: jest.fn(),
        onSelectExercise: jest.fn(),
        session: activeSession,
      }),
    );

    expect(html).toContain('data-testid="active-day-deck"');
    expect(html).toContain('Sentadilla frontal');
    expect(html).toContain('mobile.client.session.finishDay');
  });
});
