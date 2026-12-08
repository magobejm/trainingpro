// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { RoutineEditorResponse, RoutineEditorWeek } from '@trainerpro/shared';
import { ClientRoutineScreen } from './ClientRoutineScreen';

const mockBatchApi = {
  moveItem: vi.fn(async () => makeResponse().weeks[1]!),
  patchItemSet: vi.fn(async () => makeResponse().weeks[1]!),
  updateMeta: vi.fn(async () => makeResponse().weeks[1]!),
};
const mockRefresh = vi.fn(async () => undefined);
const mockToast = { error: vi.fn(), info: vi.fn(), success: vi.fn() };

function makeWeek(id: string, weekIndex: number): RoutineEditorWeek {
  return {
    days: [
      {
        blocks: [],
        dayIndex: 0,
        editable: true,
        exercises: [
          {
            displayName: 'Sentadilla',
            durationMinutes: null,
            exerciseLibraryId: 'lib-1',
            groupId: null,
            id: `ex-1-${id}`,
            lockedFields: [],
            notes: null,
            repsRange: '8-10',
            restSeconds: null,
            sets: [
              {
                advancedTechnique: null,
                id: `set-1-${id}`,
                logged: null,
                note: null,
                reps: 8,
                restSeconds: 90,
                rir: null,
                rpe: null,
                setIndex: 0,
                weightKg: 80,
              },
            ],
            sortOrder: 0,
          },
          {
            displayName: 'Press Banca',
            durationMinutes: null,
            exerciseLibraryId: 'lib-2',
            groupId: null,
            id: `ex-2-${id}`,
            lockedFields: [],
            notes: null,
            repsRange: '6-8',
            restSeconds: null,
            sets: [
              {
                advancedTechnique: null,
                id: `set-2-${id}`,
                logged: null,
                note: null,
                reps: 6,
                restSeconds: 120,
                rir: null,
                rpe: null,
                setIndex: 0,
                weightKg: 70,
              },
            ],
            sortOrder: 1,
          },
        ],
        extra: false,
        groups: [],
        id: `day-${id}`,
        outcome: 'pending',
        planned: true,
        scheduledDates: ['2026-12-09'],
        title: 'Día 1',
        warmups: [],
      },
    ],
    endsOn: '2026-12-15',
    id,
    neats: [],
    phase: weekIndex === 2 ? 'current' : 'future',
    readOnly: false,
    startsOn: '2026-12-09',
    weekIndex,
  };
}

function makeResponse(): RoutineEditorResponse {
  return {
    olderWeeks: [],
    routine: { cycleDays: 7, cycleStartsOn: '2026-12-01', id: 'cr-1', name: 'Hipertrofia' },
    weeks: [makeWeek('w2', 2), makeWeek('w3', 3)],
  };
}

vi.mock('../../../i18n', () => ({}));
vi.mock('react-i18next', () => ({
  initReactI18next: { init: () => undefined, type: '3rdParty' },
  useTranslation: () => ({
    i18n: { language: 'es' },
    t: (key: string, opts?: Record<string, unknown>) => {
      if (key === 'coach.clientRoutine.week') return `Semana ${String(opts?.n ?? '')}`;
      if (key === 'coach.routine.dayTabs.count') return `${String(opts?.count ?? 0)} ejercicios`;
      if (key === 'coach.clientRoutine.edit.confirmTitle') return '¿Seguro que quieres aplicar estos cambios?';
      if (key === 'coach.clientRoutine.edit.start') return 'Editar';
      if (key === 'coach.clientRoutine.edit.save') return 'Guardar cambios';
      if (key === 'coach.clientRoutine.edit.discard') return 'Descartar';
      if (key === 'coach.clientRoutine.edit.confirmApply') return 'Aplicar cambios';
      if (key === 'coach.clientRoutine.moveLeft') return 'Mover a la izquierda';
      if (key === 'coach.clientRoutine.moveRight') return 'Mover a la derecha';
      if (key === 'coach.routine.block.repsRange') return 'Rango de reps';
      if (key === 'coach.clientRoutine.var.weightKg') return 'Peso (kg)';
      return opts ? `${key}:${JSON.stringify(opts)}` : key;
    },
  }),
}));

vi.mock('../../../data/hooks/useClientRoutine', () => ({
  useClientRoutineBatchApi: () => ({
    forWeek: () => mockBatchApi,
    refresh: mockRefresh,
  }),
  useClientRoutineQuery: () => ({ data: makeResponse(), isError: false, isLoading: false }),
  useClientRoutineWeekQuery: () => ({ data: null }),
}));

vi.mock('../../../data/hooks/useWarmupTemplates', () => ({
  useWarmupTemplatesQuery: () => ({ data: [] }),
}));

vi.mock('../../../store/auth.store', () => ({
  useAuthStore: (sel: (s: { accessToken: string; activeRole: string }) => unknown) =>
    sel({ accessToken: 'tok', activeRole: 'coach' }),
}));

vi.mock('@trainerpro/ui', async () => {
  const actual = await vi.importActual<typeof import('@trainerpro/ui')>('@trainerpro/ui');
  return { ...actual, useToast: () => mockToast };
});

vi.mock('../components/RoutinePlanner/ExercisePickerModal', () => ({ ExercisePickerModal: () => null }));
vi.mock('./command/ProgressionCommandModal', () => ({ ProgressionCommandModal: () => null }));
vi.mock('./feedback/ClientFeedbackModal', () => ({ ClientFeedbackModal: () => null }));
vi.mock('./RoutineWeekNeats', () => ({ RoutineWeekNeats: () => null }));

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const CLIENT_ID = 'client-1';

describe('ClientRoutineScreen issue #46 edit draft workflow', () => {
  it('starts read-only, enables edit mode with left/right arrows, preserves order & inputs across week switches, and confirms with summary before saving', async () => {
    render(<ClientRoutineScreen clientId={CLIENT_ID} />);

    fireEvent.click(screen.getByText('Semana 3'));
    expect(screen.queryByLabelText('Mover a la izquierda')).toBeNull();
    expect(screen.getByText('Editar')).toBeTruthy();
    expect(screen.getByText('coach.clientRoutine.readOnly')).toBeTruthy();
    expect(screen.queryByText('coach.clientRoutine.lock.week')).toBeNull();

    fireEvent.click(screen.getByText('Editar'));
    const leftBtn = screen.getByLabelText('Mover a la izquierda');
    const rightBtn = screen.getByLabelText('Mover a la derecha');
    expect(leftBtn).toBeTruthy();
    expect(rightBtn).toBeTruthy();

    // Move first exercise Sentadilla right -> becomes second tab
    fireEvent.click(rightBtn);
    const tabsBeforeSwitch = screen.getByTestId('week-block-tabs').querySelectorAll('[role="tab"]');
    expect(tabsBeforeSwitch[0]!.textContent).toContain('Press Banca');
    expect(tabsBeforeSwitch[1]!.textContent).toContain('Sentadilla');
    expect(mockBatchApi.moveItem).not.toHaveBeenCalled();

    // Edit set weight & rep range without firing blur (simulates switching tabs/weeks while focused)
    const weightInput = screen.getByDisplayValue('80') as HTMLInputElement;
    fireEvent.focus(weightInput);
    fireEvent.change(weightInput, { target: { value: '85' } });
    const rangeInput = screen.getByLabelText('Rango de reps') as HTMLInputElement;
    fireEvent.focus(rangeInput);
    fireEvent.change(rangeInput, { target: { value: '10-12' } });
    expect(mockBatchApi.patchItemSet).not.toHaveBeenCalled();
    expect(mockBatchApi.updateMeta).not.toHaveBeenCalled();

    // Switch to Semana 2 and back to Semana 3
    fireEvent.click(screen.getByText('Semana 2'));
    expect(screen.queryByText('Semana 3 •')).toBeTruthy();
    fireEvent.click(screen.getByText('Semana 3 •'));

    const tabsAfterSwitch = screen.getByTestId('week-block-tabs').querySelectorAll('[role="tab"]');
    expect(tabsAfterSwitch[0]!.textContent).toContain('Press Banca');
    expect(tabsAfterSwitch[1]!.textContent).toContain('Sentadilla');
    expect((screen.getByDisplayValue('85') as HTMLInputElement).value).toBe('85');
    expect((screen.getByLabelText('Rango de reps') as HTMLInputElement).value).toBe('10-12');

    // Open confirm modal and verify prompt + summary before API calls
    fireEvent.click(screen.getByText('Guardar cambios'));
    expect(screen.getByText('¿Seguro que quieres aplicar estos cambios?')).toBeTruthy();
    expect(mockBatchApi.moveItem).not.toHaveBeenCalled();
    expect(mockBatchApi.patchItemSet).not.toHaveBeenCalled();
    expect(mockBatchApi.updateMeta).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('Aplicar cambios'));
    await waitFor(() => {
      expect(mockBatchApi.moveItem).toHaveBeenCalledTimes(1);
      expect(mockBatchApi.patchItemSet).toHaveBeenCalledTimes(1);
      expect(mockBatchApi.updateMeta).toHaveBeenCalledTimes(1);
      expect(mockRefresh).toHaveBeenCalledTimes(1);
      expect(screen.queryByText('¿Seguro que quieres aplicar estos cambios?')).toBeNull();
    });
  });

  it('discards pending draft changes without calling API', () => {
    render(<ClientRoutineScreen clientId={CLIENT_ID} />);
    fireEvent.click(screen.getByText('Semana 3'));
    fireEvent.click(screen.getByText('Editar'));
    fireEvent.click(screen.getByLabelText('Mover a la derecha'));

    fireEvent.click(screen.getByText('Descartar'));
    expect(mockBatchApi.moveItem).not.toHaveBeenCalled();
    expect(screen.getByText('Editar')).toBeTruthy();
    const tabs = screen.getByTestId('week-block-tabs').querySelectorAll('[role="tab"]');
    expect(tabs[0]!.textContent).toContain('Sentadilla');
    expect(tabs[1]!.textContent).toContain('Press Banca');
  });
});
