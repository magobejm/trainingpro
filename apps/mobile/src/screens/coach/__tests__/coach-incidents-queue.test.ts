import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CoachNavRow } from '../../../features/coach/CoachRows';
import { CoachHomeQueues } from '../coach-home-queues';

const capturedNavRows: Array<{ subtitle?: string; subtitleNumberOfLines?: number; title: string }> = [];

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    Pressable: ({ children }: { children?: React.ReactNode }) => react.createElement('button', null, children),
    StyleSheet: { create: (styles: unknown) => styles },
    Text: ({
      children,
      ellipsizeMode,
      numberOfLines,
    }: {
      children?: React.ReactNode;
      ellipsizeMode?: string;
      numberOfLines?: number;
    }) =>
      react.createElement(
        'span',
        { 'data-ellipsize': ellipsizeMode, 'data-lines': numberOfLines != null ? String(numberOfLines) : undefined },
        children,
      ),
    View: ({ children }: { children?: React.ReactNode }) => react.createElement('div', null, children),
  };
});

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, opts?: { defaultValue?: string }) => opts?.defaultValue ?? key }),
}));

jest.mock('../../../theme/theme', () => ({
  useThemedStyles: (factory: (t: Record<string, unknown>) => unknown) => factory({}),
}));

jest.mock('../../../features/coach/CoachUi', () => ({
  CoachStatus: () => null,
}));

jest.mock('../../../features/coach/CoachRows', () => {
  const actual = jest.requireActual<typeof import('../../../features/coach/CoachRows')>('../../../features/coach/CoachRows');
  return {
    ...actual,
    CoachNavRow: (props: {
      badge?: string;
      onPress: () => void;
      subtitle?: string;
      subtitleNumberOfLines?: number;
      title: string;
    }) => {
      capturedNavRows.push({
        subtitle: props.subtitle,
        subtitleNumberOfLines: props.subtitleNumberOfLines,
        title: props.title,
      });
      return actual.CoachNavRow(props);
    },
  };
});

beforeEach(() => {
  capturedNavRows.length = 0;
});

describe('coach incidents queue readability (#291)', () => {
  it('renders CoachNavRow subtitle with ellipsizeMode tail and requested numberOfLines', () => {
    const html = renderToStaticMarkup(
      React.createElement(CoachNavRow, {
        onPress: jest.fn(),
        subtitle: 'Media · Dolor de rodilla al bajar',
        subtitleNumberOfLines: 2,
        title: 'Ana QA',
      }),
    );
    expect(html).toContain('data-lines="2"');
    expect(html).toContain('data-ellipsize="tail"');
  });

  it('passes subtitleNumberOfLines=2 for open incidents without truncating the description string', () => {
    const description =
      'Molestia intensa en la rodilla izquierda al realizar sentadillas profundas durante la tercera y cuarta serie';
    renderToStaticMarkup(
      React.createElement(CoachHomeQueues, {
        agenda: { isError: false, isLoading: false, refetch: jest.fn() },
        c: (key: string) => key,
        onChat: jest.fn(),
        onClient: jest.fn(),
        onIncident: jest.fn(),
        onSession: jest.fn(),
        sessions: [],
        triage: {
          adherence: [],
          calls: [],
          chat: [],
          collapsed: [],
          incidents: [{ clientId: 'c1', description, id: 'inc-1', name: 'Cliente Uno', severity: 'HIGH' }],
          mood: [],
          nutrition: [],
          reports: [],
          routines: [],
          wearableSignals: [],
        },
      }),
    );
    const incidentRow = capturedNavRows.find((row) => row.title === 'Cliente Uno');
    expect(incidentRow?.subtitleNumberOfLines).toBe(2);
    expect(incidentRow?.subtitle).toBe(`HIGH · ${description}`);
  });
});
