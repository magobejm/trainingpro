import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ClientRoutine, ClientRoutineDay } from '@trainerpro/shared';
import esLocale from '../../../i18n/locales/es/common.json';
import enLocale from '../../../i18n/locales/en/common.json';
import { useClientCalendarEventsQuery, useClientCalendarSessionsQuery } from '../../../data/hooks/useClientCalendar';
import { useClientRoutineQuery, useScheduledPlanDays } from '../../../data/hooks/useClientRoutineQuery';
import { RoutineScreen } from '../RoutineScreen';
import { formatDayExerciseCount } from '../WorkoutWarmups';

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({ children }: { children?: React.ReactNode }) => react.createElement('div', null, children);
  return {
    ActivityIndicator: element,
    Pressable: element,
    ScrollView: element,
    StyleSheet: { create: (styles: unknown) => styles },
    Text: element,
    View: element,
  };
});

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => translateFrom(esLocale as Record<string, string>, key, options),
  }),
}));

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: () => null,
  Path: () => null,
}));

jest.mock('@trainerpro/ui', () => ({ Button: () => null, Modal: () => null }), { virtual: true });
jest.mock('../../../data/hooks/useClientCalendar', () => ({
  useClientCalendarEventsQuery: jest.fn(),
  useClientCalendarSessionsQuery: jest.fn(),
}));
jest.mock('../../../data/hooks/useClientRoutineQuery', () => ({
  useClientRoutineQuery: jest.fn(),
  useScheduledPlanDays: jest.fn(),
}));
jest.mock('../../../data/hooks/usePhysicalTests', () => ({ usePhysicalTestSchedulesQuery: () => ({ data: [] }) }));
jest.mock('../../../shell/client/client-shell.primitives', () => ({ OverlayBackHeader: () => null }));
jest.mock('../../../shell/client/client-shell.styles', () => ({ useClientShellStyles: () => ({}) }));
jest.mock('../../../theme/theme', () => ({
  useMobileTheme: () => ({ theme: { accentText: '#1d4ed8' } }),
  useThemedStyles: (factory: (t: Record<string, unknown>) => unknown) => factory({}),
}));
jest.mock('../ClientNeatSection', () => ({ ClientNeatSection: () => null }));
jest.mock('../ExerciseCard', () => ({ ExerciseCard: () => null }));

function translateFrom(dict: Record<string, string>, key: string, options?: Record<string, unknown>): string {
  const count = typeof options?.count === 'number' ? options.count : undefined;
  const template = (count === 1 ? dict[`${key}_one`] : dict[`${key}_other`]) ?? dict[key] ?? key;
  if (!options) return template;
  return Object.entries(options).reduce((acc, [name, value]) => acc.replaceAll(`{{${name}}}`, String(value)), template);
}

function makeExercises(count: number, prefix: string): ClientRoutineDay['exercises'] {
  return Array.from({ length: count }, (_, idx) => ({
    coachInstructions: null,
    displayName: `${prefix}-${idx + 1}`,
    groupId: null,
    groupType: null,
    id: `${prefix}-${idx + 1}`,
    lockedFields: [],
    mediaUrl: null,
    notes: null,
    repsMax: 10,
    repsMin: 8,
    restSeconds: 60,
    sets: [],
    setsPlanned: 3,
    sortOrder: idx + 1,
    targetRir: null,
    targetRpe: null,
    type: 'strength',
    youtubeUrl: null,
  }));
}

describe('formatDayExerciseCount (#280)', () => {
  const tEs = (key: string, options?: Record<string, unknown>) =>
    translateFrom(esLocale as Record<string, string>, key, options);
  const tEn = (key: string, options?: Record<string, unknown>) =>
    translateFrom(enLocale as Record<string, string>, key, options);

  it('formats routine and warmup counts consistently in Spanish and English', () => {
    expect(formatDayExerciseCount(6, 8, tEs)).toBe('6 ejercicios · 8 de calentamiento');
    expect(formatDayExerciseCount(6, 7, tEs)).toBe('6 ejercicios · 7 de calentamiento');
    expect(formatDayExerciseCount(1, 4, tEs)).toBe('1 ejercicio · 4 de calentamiento');
    expect(formatDayExerciseCount(6, 0, tEs)).toBe('6 ejercicios');
    expect(formatDayExerciseCount(6, 8, tEn)).toBe('6 exercises · 8 warm-up');
    expect(formatDayExerciseCount(1, 4, tEn)).toBe('1 exercise · 4 warm-up');
  });
});

describe('RoutineScreen unified count (#280)', () => {
  it('shows the same routine + warmup pair in the assigned list without legacy badge', () => {
    const routine: ClientRoutine = {
      expectedCompletionDays: 7,
      id: 'routine-1',
      name: 'Rutina',
      objectives: [],
      planDays: [
        {
          dayIndex: 1,
          exercises: makeExercises(6, 'd1'),
          id: 'day-1',
          notes: null,
          title: 'Día 1',
          warmups: [{ description: null, exercises: makeExercises(8, 'w1'), id: 'wu-1', name: 'Calentamiento' }],
        },
        {
          dayIndex: 2,
          exercises: makeExercises(6, 'd2'),
          id: 'day-2',
          notes: null,
          title: 'Día 2',
          warmups: [{ description: null, exercises: makeExercises(7, 'w2'), id: 'wu-2', name: 'Calentamiento' }],
        },
      ],
    };
    (useClientRoutineQuery as jest.Mock).mockReturnValue({ data: routine, isLoading: false });
    (useScheduledPlanDays as jest.Mock).mockReturnValue([]);
    (useClientCalendarEventsQuery as jest.Mock).mockReturnValue({ data: { data: [] }, isLoading: false });
    (useClientCalendarSessionsQuery as jest.Mock).mockReturnValue({ data: [] });

    const html = renderToStaticMarkup(
      React.createElement(RoutineScreen, {
        onClose: jest.fn(),
        onOpenSession: jest.fn(),
        onOpenTest: jest.fn(),
        onSelectDay: jest.fn(),
      }),
    );

    expect(html).toContain('6 ejercicios · 8 de calentamiento');
    expect(html).toContain('6 ejercicios · 7 de calentamiento');
    expect(html).not.toContain('Calentamiento · 8');
    expect(html).not.toContain('Calentamiento · 7');
  });
});
