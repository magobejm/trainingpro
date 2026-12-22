// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ClientSeriesTable } from './ClientSeriesTable';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ i18n: { language: 'es' }, t: (key: string) => key }),
}));

const EXERCISE = 'exercise' as const;
const t = (key: string) => key;

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }
});

afterEach(() => {
  cleanup();
});

describe('ClientSeriesTable planned and performed', () => {
  it('keeps planned and performed values in separate columns', () => {
    render(
      <ClientSeriesTable
        advancedOn={false}
        editable={false}
        kind={EXERCISE}
        lockedFields={[]}
        onAdd={vi.fn()}
        onOpenAdvanced={vi.fn()}
        onOpenNote={vi.fn()}
        onPatch={vi.fn()}
        onRemove={vi.fn()}
        onToggleLock={vi.fn()}
        sets={[
          {
            advancedTechnique: null,
            id: 'set-1',
            logged: { reps: 10, restSeconds: null, rir: null, rpe: 9, weightKg: 20 },
            note: null,
            reps: 10,
            rpe: 9,
            setIndex: 0,
            weightKg: 20,
          },
          {
            advancedTechnique: null,
            id: 'set-2',
            logged: null,
            note: null,
            reps: 10,
            rpe: 9,
            setIndex: 1,
            weightKg: 20,
          },
        ]}
        t={t}
      />,
    );

    expect(screen.getAllByText('coach.clientRoutine.planned').length).toBeGreaterThan(0);
    expect(screen.getAllByText('coach.clientRoutine.performed').length).toBeGreaterThan(0);
    expect(screen.getByLabelText('coach.clientRoutine.var.reps coach.clientRoutine.planned 1').textContent).toBe('10');
    expect(screen.getByLabelText('coach.clientRoutine.var.reps coach.clientRoutine.performed 1').textContent).toBe('10');
    expect(screen.getByLabelText('coach.clientRoutine.var.reps coach.clientRoutine.planned 2').textContent).toBe('10');
    expect(screen.getByLabelText('coach.clientRoutine.var.reps coach.clientRoutine.performed 2').textContent).toBe(
      'coach.clientRoutine.noPerformed',
    );
  });
});
