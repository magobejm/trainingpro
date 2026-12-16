import { describe, expect, it } from 'vitest';
import { assignedClientIds, assignedClientNames, failedClientIds, toggleClientId } from './assign-nutrition-plan.logic';

const plan = {
  assignedClients: [
    { firstName: 'Ana', id: 'c-1', lastName: 'López' },
    { firstName: 'Luis', id: 'c-2', lastName: '' },
  ],
};

describe('assign-nutrition-plan.logic', () => {
  it('lists assigned client names', () => {
    expect(assignedClientNames(plan)).toEqual(['Ana López', 'Luis']);
    expect(assignedClientNames({})).toEqual([]);
  });

  it('lists assigned client ids', () => {
    expect(assignedClientIds(plan)).toEqual(['c-1', 'c-2']);
  });

  it('toggles a client in the selection', () => {
    expect(toggleClientId(['c-1'], 'c-2')).toEqual(['c-1', 'c-2']);
    expect(toggleClientId(['c-1', 'c-2'], 'c-1')).toEqual(['c-2']);
  });

  it('returns the clients whose bulk assignment failed', () => {
    expect(
      failedClientIds([
        { clientId: 'c-1', status: 'ok' },
        { clientId: 'c-2', message: 'Client not found', status: 'error' },
      ]),
    ).toEqual(['c-2']);
  });
});
