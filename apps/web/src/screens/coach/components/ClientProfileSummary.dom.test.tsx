// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ClientView } from '../../../data/hooks/useClientsQuery';
import { ClientProfileSummary } from './ClientProfileSummary';

vi.mock('react-i18next', () => ({
  initReactI18next: { init: () => undefined, type: '3rdParty' },
  useTranslation: () => ({ i18n: { language: 'es-ES' } }),
}));

vi.mock('../../../data/hooks/useClientRecordsQuery', () => ({
  recentRecordRange: () => ({ from: '2026-11-01', to: '2026-11-07' }),
  useClientRecordsQuery: () => ({ data: { records: [] } }),
}));

afterEach(() => {
  cleanup();
});

function makeClient(overrides: Partial<ClientView> = {}): ClientView {
  return {
    allergies: null,
    avatarUrl: 'https://example.com/a.jpg',
    birthDate: null,
    coachMembershipId: 'cm-1',
    considerations: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    email: 'ana@example.com',
    fcMax: null,
    fcRest: null,
    firstName: 'Ana',
    fitnessLevel: null,
    heightCm: null,
    hipCm: null,
    id: 'c-1',
    injuries: null,
    lastName: 'Pérez',
    notes: null,
    objective: 'Fuerza',
    objectiveId: 'obj-1',
    organizationId: 'org-1',
    phone: null,
    progressPhotos: [],
    secondaryObjectives: [],
    sex: null,
    trainingPlanId: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
    waistCm: null,
    weightKg: 68.5,
    ...overrides,
  };
}

const t = (key: string, options?: Record<string, unknown>): string => {
  if (key === 'coach.clientProfile.stats.weightValue') return `${String(options?.value)} kg`;
  if (key === 'coach.clientProfile.stats.heightValue') return `${String(options?.value)} cm`;
  if (key === 'coach.clientProfile.stats.ageValue') return `${String(options?.value)} años`;
  if (key === 'coach.clientProfile.header.objective') return `Objetivo: ${String(options?.value)}`;
  if (key === 'coach.clientProfile.header.noObjective') return 'Sin objetivo definido';
  if (key === 'coach.clientProfile.notReported') return 'Sin dato';
  if (key === 'coach.clientProfile.fitness.unspecified') return 'Sin definir';
  if (key === 'coach.clientProfile.fitness.intermediate') return 'Intermedio';
  if (key === 'coach.clientProfile.actions.edit') return 'Editar perfil';
  return key;
};

describe('ClientProfileSummary', () => {
  it('omits missing metrics and undefined fitness level instead of rendering Sin dato or SIN DEFINIR', () => {
    render(<ClientProfileSummary client={makeClient()} onEdit={() => undefined} t={t} weightDraftKg={''} />);

    expect(screen.getByText('68,5 kg')).toBeTruthy();
    expect(screen.getByText('Objetivo: Fuerza')).toBeTruthy();
    expect(screen.queryByText(/Sin dato/)).toBeNull();
    expect(screen.queryByText(/Sin definir/i)).toBeNull();
    expect(screen.queryByText(/\|/)).toBeNull();
  });

  it('shows empty goal wording and all available metrics with level when defined', () => {
    render(
      <ClientProfileSummary
        client={makeClient({
          birthDate: '1995-01-10',
          fitnessLevel: 'intermediate',
          heightCm: 175,
          objective: '',
        })}
        onEdit={() => undefined}
        t={t}
        weightDraftKg={''}
      />,
    );

    expect(screen.getByText(/años · 68,5 kg · 175 cm/)).toBeTruthy();
    expect(screen.getByText('Sin objetivo definido')).toBeTruthy();
    expect(screen.getByText('Intermedio')).toBeTruthy();
  });
});
