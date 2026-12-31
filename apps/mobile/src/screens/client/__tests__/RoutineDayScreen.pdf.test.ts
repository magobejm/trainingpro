import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ClientRoutineDay, SessionItem, SessionView } from '@trainerpro/shared';
import { RoutineDayScreen } from '../RoutineDayScreen';

const capturedDays: ClientRoutineDay[] = [];

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({ children }: { children?: React.ReactNode }) => react.createElement('div', null, children);
  return {
    Pressable: ({ children }: { children?: React.ReactNode }) => react.createElement('button', null, children),
    ScrollView: element,
    StyleSheet: { create: (styles: unknown) => styles },
    Text: element,
    View: element,
  };
});
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock(
  '@trainerpro/ui',
  () => ({
    ClientRoutineDayContent: () => null,
  }),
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
  useThemedStyles: (factory: (theme: Record<string, unknown>) => unknown) =>
    factory({ accent: '#2563eb', radiusFull: 999, textOnNavy: '#ffffff' }),
}));
jest.mock('../../../theme/primitives', () => ({ PrimaryButton: () => null }));
jest.mock('../ClientRoutinePdfButton', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    ClientRoutinePdfButton: ({ day }: { day: ClientRoutineDay }) => {
      capturedDays.push(day);
      return react.createElement('span', null, `pdf:${day.title}`);
    },
  };
});
jest.mock('../ExerciseCard', () => ({ ExerciseCard: () => null }));
jest.mock('../cards/RoutineDayPreviewCards', () => ({ RoutineDayPreviewCards: () => null }));
jest.mock('../cards/ActiveDayCardDeck', () => ({ ActiveDayCardDeck: () => null }));
jest.mock('../ExerciseOrderBadge', () => ({ ExerciseOrderBadge: () => null }));
jest.mock('../MiniRestTimer', () => ({ MiniRestTimer: () => null }));
jest.mock('../WorkoutWarmups', () => ({
  RoutineBlock: ({ children }: { children?: React.ReactNode }) => children,
  WorkoutWarmups: () => null,
  formatDayExerciseCount: (routine: number, warmup: number) => `${routine}:${warmup}`,
  warmupExerciseCount: () => 0,
}));
jest.mock('../circuit-rounds', () => ({
  buildRounds: () => [],
  canRunGroup: () => false,
  findOpenStep: () => null,
  hasStartedBlock: () => false,
  loggedResolver: () => () => false,
}));

const previewDay: ClientRoutineDay = {
  dayIndex: 1,
  exercises: [],
  id: 'day-1',
  notes: 'Enfoque técnico',
  title: 'Día 1 - Pierna',
};

const activeItem: SessionItem = {
  coachInstructions: null,
  completionOrder: null,
  displayName: 'Sentadilla frontal',
  groupId: null,
  groupType: null,
  id: 'item-1',
  lockedFields: [],
  logs: [],
  notes: null,
  plannedSets: [{ advancedTechnique: null, note: null, reps: 6, setIndex: 0, weightKg: 75 }],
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

const session: SessionView = {
  clientId: 'client-1',
  finishComment: null,
  finishedAt: null,
  id: 'session-1',
  isCompleted: false,
  isIncomplete: false,
  items: [activeItem],
  postFatigue: null,
  postMood: null,
  postPain: null,
  preFatigue: null,
  preMotivation: null,
  preRecovery: null,
  sessionDate: '2026-12-17',
  sessionRpe: null,
  startMode: 'INTERACTIVE',
  startedAt: '2026-12-17T08:00:00Z',
  status: 'IN_PROGRESS',
  templateId: 'tpl-1',
  templateVersion: 1,
};

beforeEach(() => {
  capturedDays.length = 0;
});

describe('RoutineDayScreen session PDF export', () => {
  it('renders session PDF button in preview mode with the selected day only', () => {
    const html = renderToStaticMarkup(
      React.createElement(RoutineDayScreen, {
        day: previewDay,
        mode: 'preview',
        onClose: jest.fn(),
        onStart: jest.fn(),
      }),
    );

    expect(html).toContain('pdf:Día 1 - Pierna');
    expect(capturedDays).toEqual([previewDay]);
  });

  it('renders session PDF button in active mode mapped from the active session', () => {
    const html = renderToStaticMarkup(
      React.createElement(RoutineDayScreen, {
        dayTitle: 'Sesión Empuje',
        exercises: [activeItem],
        mode: 'active',
        onClose: jest.fn(),
        onFinishDay: jest.fn(),
        onSelectExercise: jest.fn(),
        session,
      }),
    );

    expect(html).toContain('pdf:Sesión Empuje');
    expect(capturedDays).toHaveLength(1);
    expect(capturedDays[0]?.title).toBe('Sesión Empuje');
    expect(capturedDays[0]?.exercises[0]?.displayName).toBe('Sentadilla frontal');
    expect(capturedDays[0]?.exercises[0]?.sets).toEqual(activeItem.plannedSets);
  });
});
