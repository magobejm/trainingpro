import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { SessionItem } from '../../../../data/hooks/useTodaySession';
import { buildRounds } from '../../circuit-rounds';
import { CircuitRunScreen } from '../../CircuitRunScreen';
import { activeCircuitStepIndex, CircuitCardDeck, resolveChainNodeState, stepsForCircuitRound } from '../CircuitCardDeck';

const mockPrefs = { cardView: false, distanceUnit: 'km' as const, language: 'es' as const, weightUnit: 'kg' as const };
const capturedButtons: Array<{ label: string; onPress?: () => void }> = [];
const overlayCalls: Array<{
  onFinish: () => void;
  onHide: () => void;
  onShift: (delta: number) => void;
  remaining: number;
  totalSeconds: number;
}> = [];
const miniCalls: Array<{ onFinish: () => void; onPress: () => void }> = [];

function textOf(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return '';
}

jest.mock('../../../../store/client-preferences.store', () => ({
  getActiveUnits: () => ({ distanceUnit: mockPrefs.distanceUnit, weightUnit: mockPrefs.weightUnit }),
  useClientPreferencesStore: Object.assign((selector: (s: typeof mockPrefs) => unknown) => selector(mockPrefs), {
    getState: () => mockPrefs,
  }),
  useUnitPreferences: () => ({ distanceUnit: mockPrefs.distanceUnit, weightUnit: mockPrefs.weightUnit }),
}));
jest.mock('../../../../store/rest-preferences.store', () => ({
  useRestPreferencesStore: (selector: (s: { defaultRestSeconds: number }) => unknown) =>
    selector({ defaultRestSeconds: 60 }),
}));
jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({
    accessibilityLabel,
    children,
    testID,
  }: {
    accessibilityLabel?: string;
    children?: React.ReactNode;
    testID?: string;
  }) => react.createElement('div', { 'aria-label': accessibilityLabel, 'data-testid': testID }, children);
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
    Modal: ({ children, visible }: { children?: React.ReactNode; visible?: boolean }) => (visible ? children : null),
    Platform: { OS: 'ios' },
    Pressable: (props: { children?: React.ReactNode; onPress?: () => void; testID?: string }) => {
      capturedButtons.push({ label: textOf(props.children), onPress: props.onPress });
      return react.createElement('button', { 'data-testid': props.testID }, props.children);
    },
    ScrollView: element,
    StatusBar: { currentHeight: 0 },
    StyleSheet: { create: (styles: unknown) => styles },
    Text: element,
    View: element,
    useWindowDimensions: () => ({ height: 800, width: 390 }),
  };
});
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));
jest.mock('@trainerpro/ui', () => ({ useToast: () => ({ show: jest.fn() }) }), { virtual: true });
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('../../ExerciseCommentModal', () => ({ ExerciseCommentModal: () => null }));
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
      emeraldBg: '#059669',
      emeraldSoft: '#d1fae5',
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
jest.mock('../../../../theme/primitives', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    PrimaryButton: ({ label, onPress }: { label: string; onPress?: () => void }) => {
      capturedButtons.push({ label, onPress });
      return react.createElement('button', null, label);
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
jest.mock('../../CircuitStepHelp', () => ({ CircuitStepHelp: () => null }));
jest.mock('../../CircuitRoundReview', () => ({ CircuitRoundReview: () => null }));
jest.mock('../../WorkoutGuideCard', () => ({ WorkoutGuideCard: () => null }));
jest.mock('../../../../features/timers/useRestCountdown', () => ({ useRestCountdown: () => 25 }));
jest.mock('../../RestTimerOverlay', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    RestTimerOverlay: (props: {
      onFinish: () => void;
      onHide: () => void;
      onShift: (delta: number) => void;
      remaining: number;
      totalSeconds: number;
    }) => {
      overlayCalls.push(props);
      return react.createElement('div', { 'data-testid': 'rest-timer-overlay' });
    },
  };
});
jest.mock('../../MiniRestTimer', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    MiniRestTimer: (props: { onFinish: () => void; onPress: () => void }) => {
      miniCalls.push(props);
      return react.createElement('div', { 'data-testid': 'mini-rest-timer' });
    },
  };
});

function groupItem(overrides: Partial<SessionItem> & { id: string }): SessionItem {
  return {
    coachInstructions: null,
    completionOrder: null,
    displayName: 'Curl barra',
    groupId: 'g-1',
    groupType: 'SUPERSET',
    lockedFields: [],
    logs: [],
    mediaUrl: '/assets/curl.jpg',
    notes: null,
    plannedSets: [],
    repsMax: 10,
    repsMin: 8,
    restSeconds: 45,
    setsPlanned: 2,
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

const supersetGroup = [
  groupItem({ id: 'ss-1', displayName: 'Press banca', youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ' }),
  groupItem({ id: 'ss-2', displayName: 'Remo con barra', sortOrder: 2 }),
];

const circuitGroup = [
  groupItem({ groupType: 'CIRCUIT', id: 'cc-1', displayName: 'Sentadilla', sortOrder: 1 }),
  groupItem({ groupType: 'CIRCUIT', id: 'cc-2', displayName: 'Zancadas', sortOrder: 2 }),
  groupItem({ groupType: 'CIRCUIT', id: 'cc-3', displayName: 'Gemelos', sortOrder: 3 }),
];

beforeEach(() => {
  mockPrefs.cardView = false;
  capturedButtons.length = 0;
  overlayCalls.length = 0;
  miniCalls.length = 0;
});

describe('CircuitCardDeck step helpers', () => {
  it('returns only active round steps and resolves step index within the active round', () => {
    const ssRounds = buildRounds(supersetGroup);
    expect(stepsForCircuitRound(ssRounds, 1).map((s) => s.key)).toEqual(['ss-1:1', 'ss-2:1']);
    expect(stepsForCircuitRound(ssRounds, 2).map((s) => s.key)).toEqual(['ss-1:2', 'ss-2:2']);

    const unequalCircuit = [
      groupItem({ groupType: 'CIRCUIT', id: 'cc-1', displayName: 'Sentadilla', setsPlanned: 3, sortOrder: 1 }),
      groupItem({ groupType: 'CIRCUIT', id: 'cc-2', displayName: 'Zancadas', setsPlanned: 2, sortOrder: 2 }),
      groupItem({ groupType: 'CIRCUIT', id: 'cc-3', displayName: 'Gemelos', setsPlanned: 2, sortOrder: 3 }),
    ];
    const ccRounds = buildRounds(unequalCircuit);
    expect(stepsForCircuitRound(ccRounds, 1)).toHaveLength(3);
    expect(stepsForCircuitRound(ccRounds, 2)).toHaveLength(3);
    expect(stepsForCircuitRound(ccRounds, 3).map((s) => s.key)).toEqual(['cc-1:3']);

    const round1 = stepsForCircuitRound(ccRounds, 1);
    const round2 = stepsForCircuitRound(ccRounds, 2);
    expect(activeCircuitStepIndex(round1, round1[1]!)).toBe(1);
    expect(activeCircuitStepIndex(round1, round2[0]!)).toBe(2);
    expect(activeCircuitStepIndex(round2, round1[0]!)).toBe(0);
    expect(activeCircuitStepIndex(round1, null)).toBe(2);
  });

  it('formats done, skipped, active, and pending chain nodes cleanly for circuits and supersets', () => {
    expect(
      resolveChainNodeState({ isActive: false, isResolved: true, isSkipped: false, position: 0, superset: false }),
    ).toEqual({ baseLabel: '1', displayLabel: '✓ 1', status: 'done' });
    expect(
      resolveChainNodeState({ isActive: false, isResolved: true, isSkipped: true, position: 1, superset: false }),
    ).toEqual({ baseLabel: '2', displayLabel: '– 2', status: 'skipped' });
    expect(
      resolveChainNodeState({ isActive: true, isResolved: false, isSkipped: false, position: 0, superset: true }),
    ).toEqual({ baseLabel: 'A1', displayLabel: 'A1', status: 'active' });
    expect(
      resolveChainNodeState({ isActive: false, isResolved: true, isSkipped: false, position: 0, superset: true }),
    ).toEqual({ baseLabel: 'A1', displayLabel: '✓ A1', status: 'done' });
    expect(
      resolveChainNodeState({ isActive: false, isResolved: false, isSkipped: false, position: 1, superset: true }),
    ).toEqual({ baseLabel: 'A2', displayLabel: 'A2', status: 'pending' });
  });
});

describe('CircuitRunScreen cardView & shared rest overlay', () => {
  it('preserves classic vertical StepCard list when cardView is false', () => {
    mockPrefs.cardView = false;
    const html = renderToStaticMarkup(
      React.createElement(CircuitRunScreen, {
        group: circuitGroup,
        onAdjustRest: jest.fn(),
        onClose: jest.fn(),
        onComplete: jest.fn(),
        onLogInterval: jest.fn(),
        onLogIsometricSet: jest.fn(),
        onLogMobilitySet: jest.fn(),
        onLogPlioSet: jest.fn(),
        onLogSet: jest.fn(),
        onLogSport: jest.fn(),
        onRestFinish: jest.fn(),
        onShiftRest: jest.fn(),
        onStartRest: jest.fn(),
        restState: null,
        sessionId: 'session-1',
      }),
    );

    expect(html).not.toContain('data-testid="circuit-card-deck"');
    expect(html).toContain('Sentadilla');
    expect(html).toContain('mobile.client.session.done');
  });

  it('renders superset and circuit card decks with chain dots, media, and Done/Skip saving', async () => {
    mockPrefs.cardView = true;
    const onLogSet = jest.fn().mockResolvedValue('synced');

    for (const group of [supersetGroup, circuitGroup]) {
      capturedButtons.length = 0;
      const html = renderToStaticMarkup(
        React.createElement(CircuitRunScreen, {
          group,
          onAdjustRest: jest.fn(),
          onClose: jest.fn(),
          onComplete: jest.fn(),
          onLogInterval: jest.fn(),
          onLogIsometricSet: jest.fn(),
          onLogMobilitySet: jest.fn(),
          onLogPlioSet: jest.fn(),
          onLogSet,
          onLogSport: jest.fn(),
          onRestFinish: jest.fn(),
          onShiftRest: jest.fn(),
          onStartRest: jest.fn(),
          restState: null,
          sessionId: 'session-1',
        }),
      );

      expect(html).toContain('data-testid="circuit-card-deck"');
      expect(html).toContain('data-testid="circuit-chain-dots"');
      expect(html).toContain('data-testid="blurred-image"');
    }

    const doneButton = capturedButtons.find((b) => b.label === 'mobile.client.session.done');
    expect(doneButton).toBeDefined();
    await doneButton!.onPress!();
    expect(onLogSet).toHaveBeenCalledWith(expect.objectContaining({ sessionItemId: 'cc-1', setIndex: 1 }));
  });
});

describe('CircuitRunScreen round-aligned counter (#201)', () => {
  it('matches CardDeck counter to active round for superset and unequal-set circuit (#201)', () => {
    mockPrefs.cardView = true;
    const unequalCircuit = [
      groupItem({ groupType: 'CIRCUIT', id: 'u-1', displayName: 'Sentadilla', setsPlanned: 3, sortOrder: 1 }),
      groupItem({ groupType: 'CIRCUIT', id: 'u-2', displayName: 'Zancadas', setsPlanned: 2, sortOrder: 2 }),
      groupItem({ groupType: 'CIRCUIT', id: 'u-3', displayName: 'Gemelos', setsPlanned: 2, sortOrder: 3 }),
    ];

    const renderGroup = (group: SessionItem[]) =>
      renderToStaticMarkup(
        React.createElement(CircuitRunScreen, {
          group,
          onAdjustRest: jest.fn(),
          onClose: jest.fn(),
          onComplete: jest.fn(),
          onLogInterval: jest.fn(),
          onLogIsometricSet: jest.fn(),
          onLogMobilitySet: jest.fn(),
          onLogPlioSet: jest.fn(),
          onLogSet: jest.fn(),
          onLogSport: jest.fn(),
          onRestFinish: jest.fn(),
          onShiftRest: jest.fn(),
          onStartRest: jest.fn(),
          restState: null,
          sessionId: 'session-1',
        }),
      );

    const supersetHtml = renderGroup(supersetGroup);
    expect(supersetHtml).toContain('1 / 2');
    expect(supersetHtml).not.toContain('1 / 4');

    const round1Html = renderGroup(unequalCircuit);
    expect(round1Html).toContain('1 / 3');
    expect(round1Html).not.toContain('1 / 7');

    const round3Circuit = [
      groupItem({
        displayName: 'Sentadilla',
        groupType: 'CIRCUIT',
        id: 'u-1',
        logs: [{ setIndex: 1 }, { setIndex: 2 }] as never,
        setsPlanned: 3,
        sortOrder: 1,
      }),
      groupItem({
        displayName: 'Zancadas',
        groupType: 'CIRCUIT',
        id: 'u-2',
        logs: [{ setIndex: 1 }, { setIndex: 2 }] as never,
        setsPlanned: 2,
        sortOrder: 2,
      }),
      groupItem({
        displayName: 'Gemelos',
        groupType: 'CIRCUIT',
        id: 'u-3',
        logs: [{ setIndex: 1 }, { setIndex: 2 }] as never,
        setsPlanned: 2,
        sortOrder: 3,
      }),
    ];
    const round3Html = renderGroup(round3Circuit);
    expect(round3Html).toContain('1 / 1');
    expect(round3Html).toContain('Sentadilla');
    expect(round3Html).not.toContain('Zancadas');
    expect(round3Html).not.toContain('Gemelos');
  });
});

describe('CircuitRunScreen shared rest overlay (#178)', () => {
  it('uses RestTimerOverlay when expanded and MiniRestTimer when collapsed for groups (#178)', () => {
    const onShiftRest = jest.fn();
    const onCollapseRest = jest.fn();
    const onExpandRest = jest.fn();
    const onRestFinish = jest.fn();

    const expandedHtml = renderToStaticMarkup(
      React.createElement(CircuitRunScreen, {
        group: supersetGroup,
        onAdjustRest: jest.fn(),
        onClose: jest.fn(),
        onCollapseRest,
        onComplete: jest.fn(),
        onExpandRest,
        onLogInterval: jest.fn(),
        onLogIsometricSet: jest.fn(),
        onLogMobilitySet: jest.fn(),
        onLogPlioSet: jest.fn(),
        onLogSet: jest.fn(),
        onLogSport: jest.fn(),
        onRestFinish,
        onShiftRest,
        onStartRest: jest.fn(),
        restState: { endAt: Date.now() + 25_000, expanded: true, lastSeenAt: Date.now(), seconds: 45, setKey: 'ss-1:1' },
        sessionId: 'session-1',
      }),
    );

    expect(expandedHtml).toContain('data-testid="rest-timer-overlay"');
    expect(overlayCalls[0]).toBeDefined();
    overlayCalls[0]!.onShift(10);
    overlayCalls[0]!.onHide();
    overlayCalls[0]!.onFinish();
    expect(onShiftRest).toHaveBeenCalledWith(10);
    expect(onCollapseRest).toHaveBeenCalledTimes(1);
    expect(onRestFinish).toHaveBeenCalledTimes(1);

    const collapsedHtml = renderToStaticMarkup(
      React.createElement(CircuitRunScreen, {
        group: supersetGroup,
        onAdjustRest: jest.fn(),
        onClose: jest.fn(),
        onCollapseRest,
        onComplete: jest.fn(),
        onExpandRest,
        onLogInterval: jest.fn(),
        onLogIsometricSet: jest.fn(),
        onLogMobilitySet: jest.fn(),
        onLogPlioSet: jest.fn(),
        onLogSet: jest.fn(),
        onLogSport: jest.fn(),
        onRestFinish,
        onShiftRest,
        onStartRest: jest.fn(),
        restState: { endAt: Date.now() + 25_000, expanded: false, lastSeenAt: Date.now(), seconds: 45, setKey: 'ss-1:1' },
        sessionId: 'session-1',
      }),
    );

    expect(collapsedHtml).toContain('data-testid="mini-rest-timer"');
    miniCalls[0]!.onPress();
    miniCalls[0]!.onFinish();
    expect(onExpandRest).toHaveBeenCalledTimes(1);
    expect(onRestFinish).toHaveBeenCalledTimes(2);
  });
});

describe('CircuitCardDeck chain progress status indicators (#202)', () => {
  it('renders done checkmarks, skipped indicator, and accessible state labels on chain nodes', () => {
    const fourStepGroup = [
      ...circuitGroup,
      groupItem({ groupType: 'CIRCUIT', id: 'cc-4', displayName: 'Hip thrust', sortOrder: 4 }),
    ];
    const rounds = buildRounds(fourStepGroup);
    const steps = rounds[0]!.steps;
    const html = renderToStaticMarkup(
      React.createElement(CircuitCardDeck, {
        busy: false,
        currentRound: 1,
        formatTargetSummary: () => '',
        onDone: jest.fn(),
        onSkip: jest.fn(),
        open: steps[2]!,
        resolved: (step) => step.position === 0 || step.position === 1,
        rounds,
        sessionId: 'session-1',
        skipped: new Set([steps[1]!.key]),
        superset: false,
        t: ((key: string) => key) as never,
        units: { distanceUnit: 'km', weightUnit: 'kg' },
      }),
    );

    expect(html).toContain('aria-label="1 · mobile.client.session.done"');
    expect(html).toContain('✓ 1');
    expect(html).toContain('aria-label="2 · mobile.client.circuit.skipped"');
    expect(html).toContain('– 2');
    expect(html).toContain('aria-label="3 · mobile.client.cardView.stepCurrent"');
    expect(html).toContain('aria-label="4 · mobile.client.cardView.stepPending"');
  });

  it('shows done checkmark on A1 in CircuitRunScreen when superset step 1 is logged', () => {
    mockPrefs.cardView = true;
    const loggedSuperset = [
      groupItem({
        displayName: 'Press banca',
        id: 'ss-1',
        logs: [{ setIndex: 1 }] as never,
      }),
      groupItem({ displayName: 'Remo con barra', id: 'ss-2', sortOrder: 2 }),
    ];
    const html = renderToStaticMarkup(
      React.createElement(CircuitRunScreen, {
        group: loggedSuperset,
        onAdjustRest: jest.fn(),
        onClose: jest.fn(),
        onComplete: jest.fn(),
        onLogInterval: jest.fn(),
        onLogIsometricSet: jest.fn(),
        onLogMobilitySet: jest.fn(),
        onLogPlioSet: jest.fn(),
        onLogSet: jest.fn(),
        onLogSport: jest.fn(),
        onRestFinish: jest.fn(),
        onShiftRest: jest.fn(),
        onStartRest: jest.fn(),
        restState: null,
        sessionId: 'session-1',
      }),
    );

    expect(html).toContain('aria-label="A1 · mobile.client.session.done"');
    expect(html).toContain('✓ A1');
    expect(html).toContain('aria-label="A2 · mobile.client.cardView.stepCurrent"');
  });
});
