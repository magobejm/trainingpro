// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { RoutineEditorResponse, RoutineEditorWeek } from '@trainerpro/shared';
import { ClientRoutineScreen } from './ClientRoutineScreen';

const mockBatchApi = {
  moveItem: vi.fn(async () => makeResponse().weeks[1]!),
  pasteItems: vi.fn(async () => makeResponse().weeks[1]!),
  patchItemSet: vi.fn(async () => makeResponse().weeks[1]!),
  updateMeta: vi.fn(async () => makeResponse().weeks[1]!),
};
const mockRefresh = vi.fn(async () => undefined);
const mockToast = { error: vi.fn(), info: vi.fn(), success: vi.fn() };

function makeExercise(
  weekId: string,
  opts: {
    id: string;
    libId: string;
    name: string;
    reps: number;
    repsRange: string;
    rest: number;
    setId: string;
    sortOrder: number;
    weight: number;
  },
) {
  return {
    displayName: opts.name,
    durationMinutes: null,
    exerciseLibraryId: opts.libId,
    groupId: null,
    id: `${opts.id}-${weekId}`,
    lockedFields: [],
    notes: null,
    repsRange: opts.repsRange,
    restSeconds: null,
    sets: [
      {
        advancedTechnique: null,
        id: `${opts.setId}-${weekId}`,
        logged: null,
        note: null,
        reps: opts.reps,
        restSeconds: opts.rest,
        rir: null,
        rpe: null,
        setIndex: 0,
        weightKg: opts.weight,
      },
    ],
    sortOrder: opts.sortOrder,
  };
}

function makeWeek(id: string, weekIndex: number): RoutineEditorWeek {
  return {
    days: [
      {
        blocks: [],
        dayIndex: 0,
        editable: true,
        exercises: [
          makeExercise(id, {
            id: 'ex-1',
            libId: 'lib-1',
            name: 'Sentadilla',
            reps: 8,
            repsRange: '8-10',
            rest: 90,
            setId: 'set-1',
            sortOrder: 0,
            weight: 80,
          }),
          makeExercise(id, {
            id: 'ex-2',
            libId: 'lib-2',
            name: 'Press Banca',
            reps: 6,
            repsRange: '6-8',
            rest: 120,
            setId: 'set-2',
            sortOrder: 1,
            weight: 70,
          }),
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
      {
        blocks: [],
        dayIndex: 1,
        editable: true,
        exercises: [
          makeExercise(id, {
            id: 'ex-3',
            libId: 'lib-3',
            name: 'Remo con barra',
            reps: 10,
            repsRange: '10-12',
            rest: 90,
            setId: 'set-3',
            sortOrder: 0,
            weight: 60,
          }),
        ],
        extra: false,
        groups: [],
        id: `day-2-${id}`,
        outcome: 'pending',
        planned: true,
        scheduledDates: ['2026-12-11'],
        title: 'Día 2',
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
      if (key === 'coach.clientRoutine.day.add.open') return 'Añadir día';
      if (key === 'coach.clientRoutine.moveUp') return 'Subir';
      if (key === 'coach.clientRoutine.moveDown') return 'Bajar';
      if (key === 'coach.routine.copy.start') return 'Copiar ejercicios';
      if (key === 'coach.routine.copy.cancel') return 'Cancelar copia';
      if (key === 'coach.routine.copy.paste') return `Pegar ejercicios (${String(opts?.count ?? 0)})`;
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

function appearsBefore(first: HTMLElement, second: HTMLElement): boolean {
  return Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe('ClientRoutineScreen vertical layout and edit draft workflow', () => {
  it('renders days and exercises vertically without tabs and saves draft across weeks', async () => {
    render(<ClientRoutineScreen clientId={CLIENT_ID} />);

    fireEvent.click(screen.getByText('Semana 3'));
    expect(screen.queryByTestId('day-tabs')).toBeNull();
    expect(screen.queryByTestId('week-block-tabs')).toBeNull();
    expect(screen.getByText(/Día 1/)).toBeTruthy();
    expect(screen.getByText(/Día 2/)).toBeTruthy();
    expect(screen.getByText('Sentadilla')).toBeTruthy();
    expect(screen.getByText('Press Banca')).toBeTruthy();
    expect(screen.getByText('Remo con barra')).toBeTruthy();
    expect(screen.queryByLabelText('Subir')).toBeNull();
    expect(screen.queryByText('+ Añadir día')).toBeNull();
    expect(screen.getByText('Editar')).toBeTruthy();
    expect(screen.getAllByText('coach.clientRoutine.outcome.pending').length).toBe(2);
    expect(screen.queryByText('coach.clientRoutine.readOnly')).toBeNull();
    expect(screen.queryByText('coach.clientRoutine.lock.week')).toBeNull();

    fireEvent.click(screen.getByText('Editar'));
    expect(screen.getByText('+ Añadir día')).toBeTruthy();
    expect(screen.queryByLabelText('Mover a la izquierda')).toBeNull();
    expect(screen.queryByLabelText('Mover a la derecha')).toBeNull();
    const downButtons = screen.getAllByLabelText('Bajar');
    expect(downButtons.length).toBe(3);

    // Move first exercise Sentadilla down -> appears after Press Banca
    fireEvent.click(downButtons[0]!);
    expect(appearsBefore(screen.getByText('Press Banca'), screen.getByText('Sentadilla'))).toBe(true);
    expect(mockBatchApi.moveItem).not.toHaveBeenCalled();

    // Edit set weight & rep range without firing blur (simulates switching weeks while focused)
    const weightInput = screen.getByDisplayValue('80') as HTMLInputElement;
    fireEvent.focus(weightInput);
    fireEvent.change(weightInput, { target: { value: '85' } });
    const rangeInput = screen.getByDisplayValue('8-10') as HTMLInputElement;
    fireEvent.focus(rangeInput);
    fireEvent.change(rangeInput, { target: { value: '12-15' } });
    expect(mockBatchApi.patchItemSet).not.toHaveBeenCalled();
    expect(mockBatchApi.updateMeta).not.toHaveBeenCalled();

    // Switch to Semana 2 and back to Semana 3
    fireEvent.click(screen.getByText('Semana 2'));
    expect(screen.queryByText('Semana 3 •')).toBeTruthy();
    fireEvent.click(screen.getByText('Semana 3 •'));

    expect(appearsBefore(screen.getByText('Press Banca'), screen.getByText('Sentadilla'))).toBe(true);
    expect((screen.getByDisplayValue('85') as HTMLInputElement).value).toBe('85');
    expect((screen.getByDisplayValue('12-15') as HTMLInputElement).value).toBe('12-15');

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
    fireEvent.click(screen.getAllByLabelText('Bajar')[0]!);
    expect(appearsBefore(screen.getByText('Press Banca'), screen.getByText('Sentadilla'))).toBe(true);

    fireEvent.click(screen.getByText('Descartar'));
    expect(mockBatchApi.moveItem).not.toHaveBeenCalled();
    expect(screen.getByText('Editar')).toBeTruthy();
    expect(appearsBefore(screen.getByText('Sentadilla'), screen.getByText('Press Banca'))).toBe(true);
  });

  it('copies an exercise from Día 1 and pastes it into Día 2 in vertical list mode', async () => {
    render(<ClientRoutineScreen clientId={CLIENT_ID} />);
    fireEvent.click(screen.getByText('Semana 3'));
    fireEvent.click(screen.getByText('Editar'));

    fireEvent.click(screen.getAllByText('Copiar ejercicios')[0]!);
    fireEvent.click(screen.getAllByRole('checkbox')[0]!);
    fireEvent.click(screen.getAllByText('Pegar ejercicios (1)')[1]!);

    expect(screen.getAllByText('Sentadilla').length).toBe(2);
    fireEvent.click(screen.getByText('Guardar cambios'));
    fireEvent.click(screen.getByText('Aplicar cambios'));

    await waitFor(() => {
      expect(mockBatchApi.pasteItems).toHaveBeenCalledWith({
        dayId: 'day-2-w3',
        items: [{ id: 'ex-1-w3', kind: 'exercise' }],
      });
    });
  });
});
