// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ClientObjectiveView, ClientView } from '../../data/hooks/useClientsQuery';
import { CALENDAR_COLORS, type RoutineDayCard } from './calendar-screen.types';
import { CalendarSidebar } from './CalendarScreen.sidebar';

const t = (key: string, opts?: Record<string, unknown>) => (opts?.color ? `${key}:${String(opts.color)}` : key);

function makeClient(id: string, firstName: string, lastName: string): ClientView {
  return {
    allergies: null,
    avatarUrl: '',
    birthDate: null,
    coachMembershipId: 'cm1',
    considerations: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    email: `${id}@example.com`,
    fcMax: null,
    fcRest: null,
    firstName,
    fitnessLevel: null,
    heightCm: null,
    hipCm: null,
    id,
    injuries: null,
    lastName,
    notes: null,
    objective: 'Hypertrophy',
    objectiveId: 'obj-1',
    organizationId: 'org-1',
    phone: null,
    progressPhotos: [],
    secondaryObjectives: [],
    sex: null,
    status: { level: 'green', reasons: [] },
    trainingPlanId: 'plan-1',
    updatedAt: '2026-01-01T00:00:00.000Z',
    waistCm: null,
    weightKg: 75,
  };
}

const OBJECTIVES: ClientObjectiveView[] = [
  { id: 'obj-1', code: 'hypertrophy', label: 'Hypertrophy', isDefault: true, sortOrder: 1 },
];
const CLIENTS: ClientView[] = [makeClient('client-1', 'Alice', 'One'), makeClient('client-2', 'Bob', 'Two')];
const ROUTINE_DAYS: RoutineDayCard[] = [
  { id: 'day-1', title: 'Upper Body', dayIndex: 0, exerciseCount: 5, color: CALENDAR_COLORS[0]!.bg },
  { id: 'day-2', title: 'Lower Body', dayIndex: 1, exerciseCount: 4, color: CALENDAR_COLORS[1]!.bg },
];

afterEach(() => {
  cleanup();
});

function readZIndex(el: HTMLElement | null): number {
  if (!el) return Number.NaN;
  const raw = window.getComputedStyle(el).zIndex || el.style.zIndex || '';
  return Number.parseInt(raw, 10);
}

function expectRaisedStackingLayers(dayCard: Element | null): void {
  const cardEl = dayCard as HTMLElement | null;
  const routineListEl = cardEl?.parentElement ?? null;
  const clientRowEl = routineListEl?.parentElement ?? null;
  expect(readZIndex(cardEl)).toBeGreaterThanOrEqual(50);
  expect(readZIndex(routineListEl)).toBeGreaterThanOrEqual(50);
  expect(readZIndex(clientRowEl)).toBeGreaterThanOrEqual(50);
}

describe('CalendarSidebar routine day color picker layering', () => {
  it('opens upward with raised stacking context on the last routine day and updates color without selecting client', () => {
    const onSelectClient = vi.fn();
    const onRoutineDayColorChange = vi.fn();

    render(
      <CalendarSidebar
        clients={CLIENTS}
        objectives={OBJECTIVES}
        selectedClient={CLIENTS[0]!}
        onSelectClient={onSelectClient}
        viewMode={'all'}
        onCoachOnlyView={vi.fn()}
        onAllView={vi.fn()}
        routineDays={ROUTINE_DAYS}
        onRoutineDayColorChange={onRoutineDayColorChange}
        t={t}
      />,
    );

    const colorButtons = screen.getAllByRole('button', { name: 'coach.calendar.sidebar.changeColor' });
    expect(colorButtons).toHaveLength(2);

    fireEvent.click(colorButtons[1]!);

    const popover = screen.getByTestId('routine-day-color-picker');
    expect(popover.style.bottom).toBe('100%');
    expect(popover.style.top).toBe('');
    expect(Number(popover.style.zIndex)).toBeGreaterThanOrEqual(50);

    const dayCard = screen.getByText('Lower Body').closest('[draggable]');
    expect(dayCard?.getAttribute('draggable')).toBe('false');
    expectRaisedStackingLayers(dayCard);

    const targetColor = CALENDAR_COLORS[5]!;
    const swatch = screen.getByRole('button', {
      name: `coach.calendar.sidebar.selectColor:${targetColor.text}`,
    });
    fireEvent.click(swatch);

    expect(onRoutineDayColorChange).toHaveBeenCalledTimes(1);
    expect(onRoutineDayColorChange).toHaveBeenCalledWith('day-2', targetColor.bg);
    expect(onSelectClient).not.toHaveBeenCalled();
    expect(screen.queryByTestId('routine-day-color-picker')).toBeNull();
  });

  it('opens downward on the first routine day, raises stacking context, and updates color without selecting client', () => {
    const onSelectClient = vi.fn();
    const onRoutineDayColorChange = vi.fn();

    render(
      <CalendarSidebar
        clients={CLIENTS}
        objectives={OBJECTIVES}
        selectedClient={CLIENTS[0]!}
        onSelectClient={onSelectClient}
        viewMode={'all'}
        onCoachOnlyView={vi.fn()}
        onAllView={vi.fn()}
        routineDays={ROUTINE_DAYS}
        onRoutineDayColorChange={onRoutineDayColorChange}
        t={t}
      />,
    );

    const colorButtons = screen.getAllByRole('button', { name: 'coach.calendar.sidebar.changeColor' });
    fireEvent.click(colorButtons[0]!);

    const popover = screen.getByTestId('routine-day-color-picker');
    expect(popover.style.top).toBe('32px');
    expect(popover.style.bottom).toBe('');
    expect(Number(popover.style.zIndex)).toBeGreaterThanOrEqual(50);

    const dayCard = screen.getByText('Upper Body').closest('[draggable]');
    expect(dayCard?.getAttribute('draggable')).toBe('false');
    expectRaisedStackingLayers(dayCard);

    const targetColor = CALENDAR_COLORS[5]!;
    const swatch = screen.getByRole('button', {
      name: `coach.calendar.sidebar.selectColor:${targetColor.text}`,
    });
    fireEvent.click(swatch);

    expect(onRoutineDayColorChange).toHaveBeenCalledTimes(1);
    expect(onRoutineDayColorChange).toHaveBeenCalledWith('day-1', targetColor.bg);
    expect(onSelectClient).not.toHaveBeenCalled();
    expect(screen.queryByTestId('routine-day-color-picker')).toBeNull();
  });
});
