import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ClientRoutineDay, ClientRoutineExercise } from '@trainerpro/shared';
import { formatPreviewExerciseSummary, PreviewExerciseCard } from '../PreviewExerciseCard';
import { buildPreviewCardItems, RoutineDayPreviewCards } from '../RoutineDayPreviewCards';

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
jest.mock('../../../../shell/client/client-shell.styles', () => ({
  useClientShellStyles: () => ({ dayExPill: {}, dayExPillText: {} }),
}));
jest.mock('../../../../theme/theme', () => ({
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
      indigo: '#4338ca',
      radius2xl: 20,
      radiusFull: 999,
      radiusMd: 10,
      radiusXl: 16,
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
jest.mock('../../WorkoutWarmups', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    RoutineBlock: ({ children }: { children?: React.ReactNode }) =>
      react.createElement('section', { 'data-testid': 'routine-block' }, children),
    WorkoutSection: ({ children, title }: { children?: React.ReactNode; title: string }) =>
      react.createElement('section', { 'data-testid': 'warmup-section', title }, children),
    warmupExerciseCount: (warmups: Array<{ exercises: unknown[] }> = []) =>
      warmups.reduce((count, entry) => count + entry.exercises.length, 0),
  };
});

function buildExercise(overrides: Partial<ClientRoutineExercise> & { id: string }): ClientRoutineExercise {
  return {
    coachInstructions: 'Controla la bajada',
    displayName: 'Sentadilla',
    groupId: null,
    groupType: null,
    lockedFields: [],
    mediaUrl: '/assets/squat.jpg',
    notes: 'Sin dolor lumbar',
    repsMax: 10,
    repsMin: 8,
    restSeconds: 90,
    sets: [{ advancedTechnique: 'topSet', note: 'Última pesada', reps: 8, setIndex: 0, weightKg: 100 }],
    setsPlanned: 1,
    sortOrder: 1,
    targetRir: null,
    targetRpe: null,
    type: 'strength',
    youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
    ...overrides,
  };
}

describe('buildPreviewCardItems & formatPreviewExerciseSummary', () => {
  it('preserves order and computes group positions for singles, supersets, and circuits', () => {
    const items = buildPreviewCardItems([
      buildExercise({ id: 'ex-1' }),
      buildExercise({ groupId: 'ss-1', groupType: 'SUPERSET', id: 'ex-2' }),
      buildExercise({ groupId: 'ss-1', groupType: 'SUPERSET', id: 'ex-3' }),
      buildExercise({ groupId: 'cc-1', groupType: 'CIRCUIT', id: 'ex-4' }),
    ]);

    expect(items.map((entry) => [entry.exercise.id, entry.blockType, entry.groupIndex, entry.groupSize])).toEqual([
      ['ex-1', 'single', 0, 1],
      ['ex-2', 'superset', 0, 2],
      ['ex-3', 'superset', 1, 2],
      ['ex-4', 'circuit', 0, 1],
    ]);
  });

  it('formats compact summary in kg and lb', () => {
    const exercise = buildExercise({ id: 'ex-1' });
    const t = ((key: string) => key) as never;
    expect(formatPreviewExerciseSummary(exercise, { distanceUnit: 'km', weightUnit: 'kg' }, t)).toBe(
      '1 client.today.set · 8-10 mobile.client.exercise.repsShort · 100 kg',
    );
    expect(formatPreviewExerciseSummary(exercise, { distanceUnit: 'mi', weightUnit: 'lb' }, t)).toContain('lb');
  });
});

describe('RoutineDayPreviewCards (#192, #203)', () => {
  it('renders compact preview cards by default with summary, indicators, and detail toggle', () => {
    const day: ClientRoutineDay = {
      dayIndex: 1,
      exercises: [
        buildExercise({
          groupId: 'ss-1',
          groupType: 'SUPERSET',
          id: 'ex-main-1',
          displayName: 'Press banca',
          youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
        }),
        buildExercise({
          groupId: 'ss-1',
          groupType: 'SUPERSET',
          id: 'ex-main-2',
          displayName: 'Remo',
          mediaUrl: null,
          youtubeUrl: null,
        }),
      ],
      id: 'day-1',
      notes: 'Hidratación',
      title: 'Torso A',
      warmups: [
        {
          description: null,
          exercises: [buildExercise({ id: 'ex-warm-1', displayName: 'Rotaciones', youtubeUrl: null })],
          id: 'w-1',
          name: 'Movilidad',
        },
      ],
    };

    const html = renderToStaticMarkup(React.createElement(RoutineDayPreviewCards, { day }));

    expect(html).toContain('data-testid="preview-warmup-deck"');
    expect(html).toContain('data-testid="preview-routine-deck"');
    expect(html).toContain('Press banca');
    expect(html).toContain('Remo');
    expect(html).toContain('Rotaciones');
    expect(html).toContain('mobile.client.session.superset · A1');
    expect(html).toContain('mobile.client.session.superset · A2');
    expect(html).toContain('data-testid="preview-exercise-summary"');
    expect(html).toContain('data-testid="preview-card-notes-indicator"');
    expect(html).toContain('data-testid="preview-card-detail-toggle"');
    expect(html).toContain('mobile.client.cardView.showDetails');
    expect(html).not.toContain('data-testid="preview-card-details"');
    expect(html).not.toContain('Controla la bajada');
    expect(html).not.toContain('Sin dolor lumbar');
    expect(html).not.toContain('Última pesada');
    expect(html).toContain('data-testid="exercise-card-media-trigger"');
    expect(html).toContain('data-testid="exercise-card-media-no-video"');
    expect(html.match(/data-testid="blurred-image"/g)).toHaveLength(3);
  });

  it('reveals full set table, advanced techniques, instructions, and trainer notes when expanded', () => {
    const html = renderToStaticMarkup(
      React.createElement(PreviewExerciseCard, {
        blockType: 'superset',
        exercise: buildExercise({ displayName: 'Press banca', id: 'ex-1' }),
        groupIndex: 0,
        groupSize: 2,
        initialExpanded: true,
      }),
    );

    expect(html).toContain('data-testid="preview-card-details"');
    expect(html).toContain('mobile.client.cardView.hideDetails');
    expect(html).toContain('Controla la bajada');
    expect(html).toContain('Sin dolor lumbar');
    expect(html).toContain('Última pesada');
    expect(html).toContain('topSet');
  });

  it('shows a loading indicator instead of empty copy while an uncached day loads (#211)', () => {
    const emptyDay: ClientRoutineDay = {
      dayIndex: 0,
      exercises: [],
      id: 'legacy-day',
      notes: null,
      title: 'Pierna',
    };
    const loadingHtml = renderToStaticMarkup(React.createElement(RoutineDayPreviewCards, { day: emptyDay, loading: true }));
    expect(loadingHtml).toContain('data-testid="preview-routine-loading"');
    expect(loadingHtml).not.toContain('client.today.empty');
    expect(loadingHtml).not.toContain('client.planning.exercisesCount');

    const loadedHtml = renderToStaticMarkup(
      React.createElement(RoutineDayPreviewCards, { day: { ...emptyDay, dayIndex: 1 }, loading: false }),
    );
    expect(loadedHtml).toContain('client.today.empty');
    expect(loadedHtml).not.toContain('data-testid="preview-routine-loading"');
  });
});
