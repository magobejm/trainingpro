// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useHelpPanelStore } from '../../../../features/help/help-panel.store';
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

vi.mock('../../../../features/client-preview/RoutineDraftPreview', () => ({
  RoutineDraftPreview: () => React.createElement('div', { 'data-testid': 'draft-preview' }),
}));

afterEach(() => {
  cleanup();
  useHelpPanelStore.getState().reset();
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

function renderTemplatePlanner(): void {
  render(
    <RoutinePlannerTopSection
      draft={makeDraft()}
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
}

function renderClientPlanner(): void {
  render(
    <RoutinePlannerTopSection
      draft={makeDraft({ name: 'rutina_1' })}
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
}

describe('RoutinePlannerTopSection', () => {
  it('opens with objectives and duration before any long planner help', () => {
    renderTemplatePlanner();

    const objectives = screen.getByText('Objetivos de la Rutina');
    const duration = screen.getByText('La semana dura (microciclo):');
    expect(objectives.compareDocumentPosition(duration) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText('El bloque dura (mesociclo):')).toBeTruthy();
    expect(screen.queryByTestId('planner-context-banner')).toBeNull();
    expect(screen.queryByTestId('planner-guidance-card')).toBeNull();
    expect(screen.queryByText(esLocale['coach.routine.context.templateHint'])).toBeNull();
    expect(screen.queryByText('¿Qué ocurre al guardar?')).toBeNull();
    expect(screen.queryByText(esLocale['help.planning.saveBody'])).toBeNull();
    expect(screen.queryByText(esLocale['coach.routine.previewCard.hint'])).toBeNull();
  });

  it('keeps Leer guía and the client preview available on a template', () => {
    renderTemplatePlanner();

    expect(screen.getByText('Leer guía')).toBeTruthy();
    expect(screen.getByText('Cómo lo verá tu cliente')).toBeTruthy();
    fireEvent.click(screen.getByText('Leer guía'));
    expect(useHelpPanelStore.getState().visible).toBe(true);
    expect(useHelpPanelStore.getState().topicId).toBe('routines');
  });

  it('keeps assign help behind Leer guía on a client plan', () => {
    renderClientPlanner();

    expect(screen.getByText('Objetivos de la Rutina')).toBeTruthy();
    expect(screen.queryByText('Plan de cliente')).toBeNull();
    expect(screen.queryByText('¿Qué ocurre al asignar?')).toBeNull();
    expect(screen.queryByText(esLocale['help.planning.assignBody'])).toBeNull();
    expect(screen.getByText('Cómo lo verá tu cliente')).toBeTruthy();
    fireEvent.click(screen.getByText('Leer guía'));
    expect(useHelpPanelStore.getState().visible).toBe(true);
    expect(useHelpPanelStore.getState().topicId).toBe('assignment');
  });
});
