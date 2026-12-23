// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { IncidentsScreen } from './IncidentsScreen';

vi.mock('react-i18next', async () => {
  const actual = await vi.importActual<typeof import('react-i18next')>('react-i18next');
  return { ...actual, useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'es' } }) };
});

vi.mock('../../data/hooks/useClientsQuery', () => ({
  useClientsQuery: () => ({
    data: [
      { id: 'ana', firstName: 'Ana', lastName: 'Ruiz', avatarUrl: null },
      { id: 'leo', firstName: 'Leo', lastName: 'Sanz', avatarUrl: null },
    ],
  }),
}));

const incident = (id: string, clientId: string, status: string) => ({
  id,
  clientId,
  status,
  description: `description ${id}`,
  severity: 'LOW',
  createdAt: '2026-12-01T10:00:00.000Z',
  adjustmentDraft: null,
  coachResponse: null,
  coachAlertedAt: null,
  reviewedAt: null,
  tag: null,
});
const rows = [incident('open-ana', 'ana', 'OPEN'), incident('done-leo', 'leo', 'REVIEWED')];

vi.mock('../../data/hooks/useIncidents', () => ({
  useIncidentsQuery: (query: { clientId?: string; status?: string } = {}) => ({
    data: rows.filter(
      (row) => (!query.clientId || row.clientId === query.clientId) && (!query.status || row.status === query.status),
    ),
    error: null,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  }),
  useReviewIncidentMutation: () => ({ isPending: false }),
  useRespondIncidentMutation: () => ({ isPending: false }),
  useTagIncidentMutation: () => ({ isPending: false }),
  useAdjustmentDraftMutation: () => ({ isPending: false }),
}));

const renderScreen = () =>
  render(
    <MemoryRouter>
      <IncidentsScreen />
    </MemoryRouter>,
  );

afterEach(cleanup);

describe('incidents inbox', () => {
  it('shows only open incidents until all are requested', () => {
    renderScreen();
    expect(screen.queryByText('description open-ana')).not.toBeNull();
    expect(screen.queryByText('description done-leo')).toBeNull();

    fireEvent.click(screen.getByText('coach.incidents.filterAll'));

    expect(screen.queryByText('description done-leo')).not.toBeNull();
  });

  it('flags in the side list the clients with open incidents', () => {
    renderScreen();
    expect(screen.getAllByLabelText('coach.incidents.hasOpen')).toHaveLength(1);
    expect(screen.getByRole('button', { name: /Ana Ruiz/ }).textContent).toContain('⚠');
    expect(screen.getByRole('button', { name: /Leo Sanz/ }).textContent).not.toContain('⚠');
  });

  it('filters the inbox by the client picked in the side list', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /Leo Sanz/ }));
    expect(screen.queryByText('description open-ana')).toBeNull();
    expect(screen.queryByText('coach.incidents.emptyOpen')).not.toBeNull();
  });
});
