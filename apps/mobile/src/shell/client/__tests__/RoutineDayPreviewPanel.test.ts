import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ClientRoutineDay } from '@trainerpro/shared';
import { useClientPlanDayQuery, useClientRoutineQuery } from '../../../data/hooks/useClientRoutineQuery';
import { scheduledWorkoutToRoutineDay } from '../../../screens/client/routine-schedule.utils';
import { RoutineDayPreviewPanel } from '../RoutineDayPreviewPanel';

const mockCapturedDays: ClientRoutineDay[] = [];

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
    react.createElement('div', { 'data-testid': testID }, children);
  return {
    ActivityIndicator: () => react.createElement('div', { 'data-testid': 'activity-indicator' }),
    StyleSheet: { create: (styles: unknown) => styles },
    View: element,
  };
});
jest.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ invalidateQueries: jest.fn() }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../../../data/hooks/useClientCalendar', () => ({
  useClientCalendarEventsQuery: () => ({ data: { data: [] }, isLoading: false }),
  useClientCalendarSessionsQuery: () => ({ data: [] }),
  useUndoSkipClientSessionMutation: () => ({ mutate: jest.fn() }),
}));
jest.mock('../../../data/hooks/useClientRoutineQuery', () => ({
  useClientPlanDayQuery: jest.fn(),
  useClientRoutineQuery: jest.fn(),
}));
jest.mock('../../../data/hooks/useTodaySession', () => ({
  useEnsureClientSessionMutation: () => ({ error: null, isError: false, isPending: false, mutate: jest.fn() }),
  usePrefetchSession: jest.fn(),
}));
jest.mock('../../../screens/client/RoutineDayScreen', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    RoutineDayScreen: (props: { day: ClientRoutineDay }) => {
      mockCapturedDays.push(props.day);
      const summary =
        props.day.exercises.length > 0 ? props.day.exercises.map((item) => item.displayName).join(',') : 'empty';
      return react.createElement('div', { 'data-testid': 'routine-day-screen' }, `${props.day.title}:${summary}`);
    },
  };
});
jest.mock('../client-shell.primitives', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    OverlayBackHeader: () => react.createElement('header', { 'data-testid': 'overlay-back-header' }),
  };
});
jest.mock('../../../theme/ConfirmModal', () => ({ ConfirmModal: () => null }));
jest.mock('../../../theme/theme', () => ({ useMobileTheme: () => ({ theme: { accent: '#2563eb' } }) }));
jest.mock('../client-shell.styles', () => ({ useClientShellStyles: () => ({}) }));

const exercise: ClientRoutineDay['exercises'][number] = {
  coachInstructions: null,
  displayName: 'Sentadilla',
  groupId: null,
  groupType: null,
  id: 'ex-1',
  lockedFields: [],
  mediaUrl: null,
  notes: null,
  repsMax: 8,
  repsMin: 6,
  restSeconds: 120,
  sets: [],
  setsPlanned: 3,
  sortOrder: 1,
  targetRir: null,
  targetRpe: null,
  type: 'strength',
  youtubeUrl: null,
};

const placeholderDay = scheduledWorkoutToRoutineDay({
  completed: false,
  date: '2026-10-19',
  planDayId: 'legacy-day',
  routineDay: null,
  sessionId: null,
  title: 'Pata',
});

const loadedDay: ClientRoutineDay = {
  dayIndex: 1,
  exercises: [exercise],
  id: 'legacy-day',
  notes: null,
  title: 'Pata',
};

const emptyLoadedDay: ClientRoutineDay = {
  dayIndex: 1,
  exercises: [],
  id: 'legacy-day',
  notes: null,
  title: 'Pata',
};

function renderPanel(day: ClientRoutineDay, view?: Parameters<typeof RoutineDayPreviewPanel>[0]['view']) {
  return renderToStaticMarkup(
    React.createElement(RoutineDayPreviewPanel, {
      day,
      onClose: jest.fn(),
      onOpenSession: jest.fn(),
      view,
    }),
  );
}

beforeEach(() => {
  mockCapturedDays.length = 0;
  jest.clearAllMocks();
  (useClientRoutineQuery as jest.Mock).mockReturnValue({ data: { planDays: [] } });
  (useClientPlanDayQuery as jest.Mock).mockReturnValue({ data: undefined, isLoading: false });
});

describe('RoutineDayPreviewPanel placeholder days (#211)', () => {
  it('fetches and shows loading header+spinner for an uncached placeholder day', () => {
    (useClientPlanDayQuery as jest.Mock).mockReturnValue({ data: undefined, isLoading: true });

    const html = renderPanel(placeholderDay);

    expect(useClientPlanDayQuery).toHaveBeenCalledWith('legacy-day', undefined);
    expect(html).toContain('data-testid="routine-day-loading"');
    expect(html).toContain('data-testid="overlay-back-header"');
    expect(html).not.toContain('data-testid="routine-day-screen"');
  });

  it('renders the loaded exercises once the placeholder day resolves', () => {
    (useClientPlanDayQuery as jest.Mock).mockReturnValue({ data: loadedDay, isLoading: false });

    const html = renderPanel(placeholderDay);

    expect(html).toContain('data-testid="routine-day-screen"');
    expect(html).toContain('Pata:Sentadilla');
    expect(html).not.toContain('data-testid="routine-day-loading"');
  });

  it('renders the empty screen state once loading finishes for an empty day', () => {
    (useClientPlanDayQuery as jest.Mock).mockReturnValue({ data: emptyLoadedDay, isLoading: false });

    const html = renderPanel(placeholderDay);

    expect(html).toContain('data-testid="routine-day-screen"');
    expect(html).toContain('Pata:empty');
    expect(html).not.toContain('data-testid="routine-day-loading"');
  });
});

describe('RoutineDayPreviewPanel cached and dated days (#211)', () => {
  it('opens a cached day directly without fetching or showing loading', () => {
    const html = renderPanel(loadedDay);

    expect(useClientPlanDayQuery).toHaveBeenCalledWith(null, undefined);
    expect(html).toContain('data-testid="routine-day-screen"');
    expect(html).toContain('Pata:Sentadilla');
    expect(html).not.toContain('data-testid="routine-day-loading"');
  });

  it('uses the cached routine day when a placeholder matches routineQuery.data.planDays', () => {
    (useClientRoutineQuery as jest.Mock).mockReturnValue({ data: { planDays: [loadedDay] } });

    const html = renderPanel(placeholderDay);

    expect(useClientPlanDayQuery).toHaveBeenCalledWith(null, undefined);
    expect(html).toContain('data-testid="routine-day-screen"');
    expect(html).toContain('Pata:Sentadilla');
    expect(html).not.toContain('data-testid="routine-day-loading"');
  });

  it('fetches with the calendar date and shows loading header+spinner when view is provided', () => {
    (useClientPlanDayQuery as jest.Mock).mockReturnValue({ data: undefined, isLoading: true });
    const view = { on: '2026-10-19', outcome: 'pending' as const, performed: false, sessionId: null, skipReason: null };

    const html = renderPanel({ ...loadedDay, id: 'day-1' }, view);

    expect(useClientPlanDayQuery).toHaveBeenCalledWith('day-1', '2026-10-19');
    expect(html).toContain('data-testid="routine-day-loading"');
    expect(html).toContain('data-testid="overlay-back-header"');
  });

  it('reuses the routine day for today view without firing a redundant plan-days fetch (#220)', () => {
    const today = new Date();
    const todayStr = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');
    (useClientRoutineQuery as jest.Mock).mockReturnValue({ data: { planDays: [loadedDay] } });
    const view = { on: todayStr, outcome: 'pending' as const, performed: false, sessionId: null, skipReason: null };

    const html = renderPanel({ ...emptyLoadedDay, id: loadedDay.id }, view);

    expect(useClientPlanDayQuery).toHaveBeenCalledWith(null, todayStr);
    expect(html).toContain('data-testid="routine-day-screen"');
    expect(html).toContain('Pata:Sentadilla');
  });
});
