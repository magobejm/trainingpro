// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TechniqueEvaluatorScreen } from './TechniqueEvaluatorScreen';

const mocks = vi.hoisted(() => ({
  mutation: {
    data: undefined as unknown,
    error: null as Error | null,
    isError: false,
    isPending: false,
    isSuccess: false,
    mutateAsync: vi.fn(),
    reset: vi.fn(),
  },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('../../data/hooks/ai/useAnalyzeTechniqueMutation', () => ({
  useAnalyzeTechniqueMutation: () => mocks.mutation,
}));

describe('TechniqueEvaluatorScreen', () => {
  let blobCounter = 0;
  let createObjectURLMock: ReturnType<typeof vi.fn>;
  let revokeObjectURLMock: ReturnType<typeof vi.fn>;
  const origCreate = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
  const origRevoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');

  beforeEach(() => {
    blobCounter = 0;
    mocks.mutation = {
      data: undefined,
      error: null,
      isError: false,
      isPending: false,
      isSuccess: false,
      mutateAsync: vi.fn(),
      reset: vi.fn(),
    };
    createObjectURLMock = vi.fn(() => {
      blobCounter += 1;
      return `blob:mock-${blobCounter}`;
    });
    revokeObjectURLMock = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURLMock, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURLMock, writable: true });
  });

  afterEach(() => {
    cleanup();
    if (origCreate) Object.defineProperty(URL, 'createObjectURL', origCreate);
    if (origRevoke) Object.defineProperty(URL, 'revokeObjectURL', origRevoke);
    vi.restoreAllMocks();
  });

  it('creates a Blob URL on file drop and revokes it on replace, reset, and unmount', async () => {
    const view = render(<TechniqueEvaluatorScreen />);
    const input = view.container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toBeTruthy();

    const firstFile = new File(['img1'], 'squat.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [firstFile] } });

    await waitFor(() => {
      expect(createObjectURLMock).toHaveBeenCalledTimes(1);
    });
    expect(revokeObjectURLMock).not.toHaveBeenCalled();

    const secondFile = new File(['img2'], 'deadlift.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [secondFile] } });

    await waitFor(() => {
      expect(createObjectURLMock).toHaveBeenCalledTimes(2);
      expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:mock-1');
    });

    mocks.mutation.isSuccess = true;
    mocks.mutation.data = {
      analisis_puntos_clave: { alineacion_articulaciones: 'ok', espalda: 'neutral', rango_movimiento: 'full' },
      correccion_inmediata: 'Keep chest up',
      ejercicio: 'Deadlift',
      errores_detectados: ['None'],
      fase_movimiento: 'Concentric',
      score_seguridad: 90,
    };
    view.rerender(<TechniqueEvaluatorScreen />);

    const resetBtn = screen.getByRole('button', { name: 'app.evaluator.resetAction' });
    fireEvent.click(resetBtn);
    await waitFor(() => {
      expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:mock-2');
    });

    mocks.mutation.isSuccess = false;
    mocks.mutation.data = undefined;
    view.rerender(<TechniqueEvaluatorScreen />);

    const thirdInput = view.container.querySelector('input[type="file"]') as HTMLInputElement;
    const thirdFile = new File(['img3'], 'press.png', { type: 'image/png' });
    fireEvent.change(thirdInput, { target: { files: [thirdFile] } });

    await waitFor(() => {
      expect(createObjectURLMock).toHaveBeenCalledTimes(3);
    });

    view.unmount();
    expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:mock-3');
  });

  it('renders EntertainingLoader cleanly without framer-motion when pending', () => {
    mocks.mutation.isPending = true;
    render(<TechniqueEvaluatorScreen />);
    expect(screen.getByText('app.evaluator.loading.1')).toBeTruthy();
    expect(screen.getByText('app.evaluator.waitSubtext')).toBeTruthy();
  });
});
