// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ClientView } from '../../../data/hooks/useClientsQuery';
import { ClientsDirectoryPanel } from './ClientsDirectoryPanel';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const t = (key: string) => key;

function makeClient(id: string, firstName: string, trainingPlanId: string | null): ClientView {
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
    lastName: 'Tester',
    notes: null,
    objective: 'Hypertrophy',
    objectiveId: 'obj1',
    organizationId: 'org1',
    phone: null,
    progressPhotos: [],
    secondaryObjectives: [],
    sex: null,
    status: { level: 'amber', reasons: [{ code: 'adherence_low', adherencePercent: 40 }] },
    trainingPlanId,
    updatedAt: '2026-01-01T00:00:00.000Z',
    waistCm: null,
    weightKg: 75,
  };
}

function baseProps(overrides: Partial<React.ComponentProps<typeof ClientsDirectoryPanel>> = {}) {
  return {
    clients: [],
    clientsError: null,
    clientsLoading: false,
    objectiveFilter: 'ALL',
    onObjectiveFilterChange: vi.fn(),
    onOrderChange: vi.fn(),
    onRetry: vi.fn(),
    onSearchValueChange: vi.fn(),
    onSelectClient: vi.fn(),
    order: 'name' as const,
    searchValue: '',
    selectedClientId: '',
    t,
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
});

describe('ClientsDirectoryPanel', () => {
  it('renders loading skeleton through QueryResult', () => {
    render(<ClientsDirectoryPanel {...baseProps({ clientsLoading: true })} />);
    expect(screen.getByRole('progressbar')).toBeTruthy();
  });

  it('renders error alert and invokes onRetry when Retry is clicked', () => {
    const onRetry = vi.fn();
    render(<ClientsDirectoryPanel {...baseProps({ clientsError: new Error('network'), onRetry })} />);
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'coach.status.retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders empty state when there are no clients', () => {
    render(<ClientsDirectoryPanel {...baseProps()} />);
    expect(screen.getByText('coach.clients.empty')).toBeTruthy();
    expect(screen.getByText('coach.clients.emptyHint')).toBeTruthy();
  });

  it('renders client cards with status dots in ready state', () => {
    const clients = [makeClient('c1', 'Ana', 'plan-1'), makeClient('c2', 'Luis', null)];
    render(<ClientsDirectoryPanel {...baseProps({ clients })} />);
    expect(screen.getByText('Ana Tester')).toBeTruthy();
    expect(screen.getByText('Luis Tester')).toBeTruthy();
    expect(screen.getAllByText('75 kg')).toHaveLength(2);
    expect(screen.getByText('coach.clients.card.planAssigned')).toBeTruthy();
    expect(screen.getByText('coach.clients.card.planPending')).toBeTruthy();
    expect(screen.getAllByLabelText(/^coach\.clients\.status\.amber/)).toHaveLength(4);
    expect(screen.getAllByText('coach.clients.status.reason.adherence_low')).toHaveLength(2);
    expect(screen.getByRole('button', { name: /^Ana Tester\. coach\.clients\.status\.amber/ })).toBeTruthy();
  });

  it('explains the available bulk actions before any client is selected', () => {
    render(<ClientsDirectoryPanel {...baseProps({ clients: [makeClient('c1', 'Ana', 'plan-1')] })} />);
    expect(screen.queryByText('coach.bulk.empty')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'coach.bulk.title' }));
    expect(screen.getByText('coach.bulk.selected')).toBeTruthy();
    expect(screen.getByText('coach.bulk.empty')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'coach.bulk.kind.assignRoutine' })).toBeNull();
  });
});
