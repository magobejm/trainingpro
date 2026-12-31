// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RoutineEditorDay } from '@trainerpro/shared';
import { RoutineDayCard, type RoutineDayActions } from './RoutineDayCard';

const t = (key: string) => key;

const actions: RoutineDayActions = {
  onAddExercise: vi.fn(),
  onAddSet: vi.fn(),
  onDuplicate: vi.fn(),
  onGroup: vi.fn(),
  onMeta: vi.fn(),
  onDeleteDay: vi.fn(),
  onRenameDay: vi.fn(),
  onPlace: vi.fn(),
  onPatchSet: vi.fn(),
  onRemoveItem: vi.fn(),
  onRemoveSet: vi.fn(),
  onReplace: vi.fn(),
  onWarmups: vi.fn(),
  warmup: {
    onAddItem: vi.fn(),
    onAddSet: vi.fn(),
    onMeta: vi.fn(),
    onPatchSet: vi.fn(),
    onRemoveItem: vi.fn(),
    onRemoveSet: vi.fn(),
    onReplaceItem: vi.fn(),
  },
};

function makeDay(overrides: Partial<RoutineEditorDay> = {}): RoutineEditorDay {
  return {
    blocks: [],
    dayIndex: 1,
    editable: false,
    exercises: [],
    extra: false,
    groups: [],
    id: 'day-1',
    outcome: 'incomplete',
    planned: true,
    scheduledDates: ['2026-12-18'],
    title: 'Pata',
    warmups: [],
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
});

describe('RoutineDayCard status', () => {
  it('shows one status when an incomplete day is locked by the client', () => {
    render(<RoutineDayCard actions={actions} cycleDays={7} day={makeDay()} t={t} />);
    expect(screen.getByText('coach.clientRoutine.outcome.incomplete')).toBeTruthy();
    expect(screen.queryByText('coach.clientRoutine.lock.day')).toBeNull();
    expect(screen.queryByText('coach.clientRoutine.readOnly')).toBeNull();
  });
});
