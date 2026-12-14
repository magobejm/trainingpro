// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import esLocale from '../../../../i18n/locales/es/common.json';
import type { DraftState } from '../../RoutinePlanner.types';
import { ROUTINE_LABELS } from './planner-labels';
import { RoutinePlannerTopSection } from './RoutinePlannerTopSection';

const translateEs = (key: string, options?: Record<string, unknown>): string => {
  const dict = esLocale as Record<string, string>;
  let raw = dict[key];
  if (!raw && options && typeof options.count === 'number') {
    raw = dict[`${key}_${options.count === 1 ? 'one' : 'other'}`] ?? dict[key];
  }
  let text = raw ?? key;
  if (options) {
    for (const [k, v] of Object.entries(options)) text = text.replaceAll(`{{${k}}}`, String(v));
  }
  return text;
};

vi.mock('react-i18next', () => ({
  initReactI18next: { init: () => undefined, type: '3rdParty' },
  useTranslation: () => ({ i18n: { language: 'es' }, t: translateEs }),
}));

vi.mock('../../../../features/help/HelpLinks', () => ({
  HelpTopicLink: () => React.createElement('span', { 'data-testid': 'help-topic-link' }, 'Leer guía'),
}));

vi.mock('../../../../features/client-preview/RoutineDraftPreview', () => ({
  RoutineDraftPreview: () => React.createElement('div', { 'data-testid': 'draft-preview' }),
}));

afterEach(() => {
  cleanup();
});

function makeDraft(overrides: Partial<DraftState> = {}): DraftState {
  return {
    days: [],
    expectedCompletionDays: 7,
    mesocycleMicrocycles: 4,
    name: 'Hipertrofia 4 días',
    neats: [],
    objectiveIds: [],
    scope: 'COACH',
    ...overrides,
  };
}

describe('RoutinePlannerTopSection', () => {
  it('shows template context, visible guidance & client preview, and plain duration labels ahead of microcycle/mesocycle', () => {
    render(
      <RoutinePlannerTopSection
        draft={makeDraft()}
        editingId={'tpl-1'}
        isClientPlan={false}
        isDraft={false}
        isReadOnly={false}
        labels={ROUTINE_LABELS}
        objectiveOptions={[]}
        saveSuccess={false}
        setDraft={() => undefined}
        showAssign={false}
        t={translateEs}
      />,
    );

    expect(screen.getByText('Plantilla')).toBeTruthy();
    expect(screen.getByText('Hipertrofia 4 días')).toBeTruthy();
    expect(screen.getByText('¿Qué ocurre al guardar?')).toBeTruthy();
    expect(screen.getByText(esLocale['help.planning.saveBody'])).toBeTruthy();
    expect(screen.getAllByText('Cómo lo verá tu cliente').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('La semana dura (microciclo):')).toBeTruthy();
    expect(screen.getByText('El bloque dura (mesociclo):')).toBeTruthy();
  });

  it('identifies client plans with the client name and assign guidance', () => {
    render(
      <RoutinePlannerTopSection
        clientName={'Ana Pérez'}
        draft={makeDraft({ name: 'rutina_1' })}
        editingId={'tpl-1'}
        isClientPlan
        isDraft={false}
        isReadOnly
        labels={ROUTINE_LABELS}
        objectiveOptions={[]}
        saveSuccess={false}
        setDraft={() => undefined}
        showAssign
        t={translateEs}
      />,
    );

    expect(screen.getByText('Plan de cliente')).toBeTruthy();
    expect(screen.getByText('Plan de Ana Pérez · Rutina 1')).toBeTruthy();
    expect(screen.getByText('¿Qué ocurre al asignar?')).toBeTruthy();
    expect(screen.getByText(esLocale['help.planning.assignBody'])).toBeTruthy();
  });
});
