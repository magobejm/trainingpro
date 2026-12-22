import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildMonthGrid } from '../client-calendar.helpers';
import {
  MONTH_CELL_MIN_HEIGHT,
  MONTH_ROW_GAP,
  MonthGrid,
  chunkCalendarWeeks,
  monthGridMinHeight,
} from '../ClientCalendarGrid';
import { calendarScrollBottomPadding } from '../ClientCalendarScreen';

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({ children, style, testID }: { children?: React.ReactNode; style?: unknown; testID?: string }) =>
    react.createElement('div', { 'data-style': style ? JSON.stringify(style) : undefined, 'data-testid': testID }, children);
  return {
    Pressable: element,
    ScrollView: element,
    StyleSheet: { create: (styles: unknown) => styles },
    Text: element,
    View: element,
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock('../../../theme/theme', () => ({
  useMobileTheme: () => ({
    isDark: false,
    theme: {
      accent: '#2563eb',
      accentSoft: '#dbeafe',
      accentText: '#1d4ed8',
      bgCard: '#ffffff',
      border: '#dbeafe',
      textMuted: '#64748b',
      textOnNavy: '#ffffff',
      textStrong: '#0f172a',
    },
  }),
  useThemedStyles: (factory: (t: Record<string, unknown>) => unknown) =>
    factory({
      accent: '#2563eb',
      accentSoft: '#dbeafe',
      accentText: '#1d4ed8',
      bgCard: '#ffffff',
      border: '#dbeafe',
      textMuted: '#64748b',
      textOnNavy: '#ffffff',
      textStrong: '#0f172a',
    }),
}));

jest.mock('../../../data/hooks/useClientCalendar', () => ({
  useClientCalendarEventsQuery: () => ({ data: { data: [] } }),
  useClientCalendarSessionsQuery: () => ({ data: [] }),
  useClientCalendarSummaryQuery: () => ({ data: undefined }),
}));

jest.mock('../../../data/hooks/useClientRoutineQuery', () => ({
  useClientRoutineQuery: () => ({ data: { planDays: [] } }),
  usePlanDaysForDates: () => new Map(),
}));

jest.mock('@trainerpro/ui', () => ({ useToast: () => ({ error: jest.fn(), success: jest.fn() }) }), { virtual: true });
jest.mock('../ClientCalendarDayDetail', () => ({ ClientNoteEditor: () => null, DayDetailModal: () => null }));
jest.mock('../ClientCalendarCallPanel', () => ({ CalendarCallPanel: () => null }));
jest.mock('../../../i18n', () => ({}));

jest.mock('../../../store/client-preferences.store', () => ({
  useClientPreferencesStore: Object.assign(
    (selector: (s: { weekStart: 'mon' }) => unknown) => selector({ weekStart: 'mon' }),
    { getState: () => ({ language: 'es', weekStart: 'mon' }) },
  ),
}));

describe('calendar month grid layout (#290)', () => {
  it('splits 35-day and 42-day months into 5 and 6 full 7-day rows', () => {
    const fiveWeekCells = buildMonthGrid(new Date(2026, 11, 1), 'mon');
    const sixWeekCells = buildMonthGrid(new Date(2026, 7, 1), 'mon');

    const fiveWeeks = chunkCalendarWeeks(fiveWeekCells);
    const sixWeeks = chunkCalendarWeeks(sixWeekCells);

    expect(fiveWeeks).toHaveLength(5);
    expect(fiveWeeks.every((row) => row.length === 7)).toBe(true);
    expect(sixWeeks).toHaveLength(6);
    expect(sixWeeks.every((row) => row.length === 7)).toBe(true);
  });

  it('reserves full grid height and bottom padding above navigation bar', () => {
    const rowHeight = MONTH_CELL_MIN_HEIGHT + MONTH_ROW_GAP;
    expect(monthGridMinHeight(5)).toBe(5 * rowHeight);
    expect(monthGridMinHeight(6)).toBe(6 * rowHeight);
    expect(calendarScrollBottomPadding(0)).toBe(96);
    expect(calendarScrollBottomPadding(34)).toBe(114);
  });

  it('renders MonthGrid with reserved minHeight and the final day of the month', () => {
    const cells = buildMonthGrid(new Date(2026, 11, 1), 'mon');
    const html = renderToStaticMarkup(
      React.createElement(MonthGrid, {
        cells,
        dayData: new Map(),
        onSelectDay: jest.fn(),
        todayStr: '2026-12-22',
        weekStart: 'mon',
      }),
    );

    expect(html).toContain('data-testid="calendar-month-grid"');
    expect(html).toContain(`minHeight&quot;:${monthGridMinHeight(5)}`);
    expect(html).toContain('>31<');
  });
});
