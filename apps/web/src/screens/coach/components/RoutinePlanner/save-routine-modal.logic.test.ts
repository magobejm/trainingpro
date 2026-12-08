import { describe, expect, it } from 'vitest';
import type { ClientView } from '../../../../data/hooks/useClientsQuery';
import { assignButtonState, filterAssignClients, resolveClientAssignmentStatus } from './save-routine-modal.logic';

function makeClient(overrides: Partial<ClientView> = {}): ClientView {
  return {
    allergies: null,
    avatarUrl: '',
    birthDate: null,
    coachMembershipId: 'coach-1',
    considerations: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    email: 'ana@example.com',
    fcMax: null,
    fcRest: null,
    firstName: 'Ana',
    fitnessLevel: null,
    heightCm: null,
    hipCm: null,
    id: 'client-1',
    injuries: null,
    lastName: 'Pérez',
    notes: null,
    objective: 'Hypertrophy',
    objectiveId: 'obj-1',
    organizationId: 'org-1',
    phone: null,
    progressPhotos: [],
    secondaryObjectives: [],
    sex: null,
    trainingPlanId: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
    waistCm: null,
    weightKg: null,
    ...overrides,
  };
}

describe('resolveClientAssignmentStatus', () => {
  it('returns none when client has no active trainingPlanId', () => {
    expect(resolveClientAssignmentStatus(makeClient({ trainingPlanId: null }), 'tpl-1')).toEqual({
      relation: 'none',
      currentRoutineName: null,
    });
    expect(resolveClientAssignmentStatus(makeClient({ trainingPlanId: '' }), 'tpl-1')).toEqual({
      relation: 'none',
      currentRoutineName: null,
    });
  });

  it('returns same when normalized UUIDs match regardless of hyphens or case', () => {
    const client = makeClient({
      trainingPlanId: 'AAAAAAAA-AAAA-AAAA-AAAA-AAAAAAAAAAAA',
      trainingPlan: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', name: '  Fuerza 4D  ' },
    });
    expect(resolveClientAssignmentStatus(client, 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')).toEqual({
      relation: 'same',
      currentRoutineName: 'Fuerza 4D',
    });
  });

  it('falls back to raw string comparison for non-UUID identifiers', () => {
    const client = makeClient({
      trainingPlanId: 'custom-plan-1',
      trainingPlan: { id: 'custom-plan-1', name: 'Hipertrofia' },
    });
    expect(resolveClientAssignmentStatus(client, 'custom-plan-1')).toEqual({
      relation: 'same',
      currentRoutineName: 'Hipertrofia',
    });
  });

  it('returns other when client has a different routine or templateId is absent', () => {
    const client = makeClient({
      trainingPlanId: 'plan-a',
      trainingPlan: { id: 'plan-a', name: 'Full Body' },
    });
    expect(resolveClientAssignmentStatus(client, 'plan-b')).toEqual({
      relation: 'other',
      currentRoutineName: 'Full Body',
    });
    expect(resolveClientAssignmentStatus(client, null)).toEqual({
      relation: 'other',
      currentRoutineName: 'Full Body',
    });
  });

  it('normalizes empty or missing trainingPlan name to null', () => {
    const client = makeClient({
      trainingPlanId: 'plan-a',
      trainingPlan: { id: 'plan-a', name: '   ' },
    });
    expect(resolveClientAssignmentStatus(client, 'plan-b')).toEqual({
      relation: 'other',
      currentRoutineName: null,
    });
    expect(resolveClientAssignmentStatus(makeClient({ trainingPlanId: 'plan-a' }), 'plan-b')).toEqual({
      relation: 'other',
      currentRoutineName: null,
    });
  });
});

describe('filterAssignClients', () => {
  const clients = [
    makeClient({ id: 'c1', firstName: 'Ana', lastName: 'Pérez', email: 'ana@gym.com', objectiveId: 'hypertrophy' }),
    makeClient({ id: 'c2', firstName: 'Luis', lastName: 'Gómez', email: 'luis@gym.com', objectiveId: 'fat-loss' }),
    makeClient({ id: 'c3', firstName: 'María', lastName: 'López', email: 'maria@gym.com', objectiveId: 'hypertrophy' }),
  ];

  it('filters by accent-insensitive search across name and email', () => {
    expect(filterAssignClients(clients, 'perez', null).map((c) => c.id)).toEqual(['c1']);
    expect(filterAssignClients(clients, 'luis@gym', null).map((c) => c.id)).toEqual(['c2']);
  });

  it('filters by selected objectiveId and combines with search', () => {
    expect(filterAssignClients(clients, '', 'hypertrophy').map((c) => c.id)).toEqual(['c1', 'c3']);
    expect(filterAssignClients(clients, 'maria', 'hypertrophy').map((c) => c.id)).toEqual(['c3']);
    expect(filterAssignClients(clients, 'luis', 'hypertrophy')).toEqual([]);
  });
});

describe('assignButtonState', () => {
  it('disables button when no client is selected', () => {
    expect(assignButtonState(null, true)).toEqual({
      disabled: true,
      isAlreadyAssigned: false,
      isReplacement: false,
    });
    expect(assignButtonState(null, false)).toEqual({
      disabled: true,
      isAlreadyAssigned: false,
      isReplacement: false,
    });
  });

  it('disables already-assigned same routine only in global assign-only mode', () => {
    const same = { relation: 'same' as const, currentRoutineName: 'Fuerza' };
    expect(assignButtonState(same, true)).toEqual({
      disabled: true,
      isAlreadyAssigned: true,
      isReplacement: false,
    });
    expect(assignButtonState(same, false)).toEqual({
      disabled: false,
      isAlreadyAssigned: false,
      isReplacement: false,
    });
  });

  it('marks replacement when client has another routine', () => {
    const other = { relation: 'other' as const, currentRoutineName: 'Cardio' };
    expect(assignButtonState(other, true)).toEqual({
      disabled: false,
      isAlreadyAssigned: false,
      isReplacement: true,
    });
    expect(assignButtonState(other, false)).toEqual({
      disabled: false,
      isAlreadyAssigned: false,
      isReplacement: true,
    });
  });

  it('enables button cleanly when client has no active routine', () => {
    const none = { relation: 'none' as const, currentRoutineName: null };
    expect(assignButtonState(none, true)).toEqual({
      disabled: false,
      isAlreadyAssigned: false,
      isReplacement: false,
    });
  });
});
