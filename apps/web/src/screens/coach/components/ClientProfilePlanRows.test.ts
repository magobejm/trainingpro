import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { ClientProfilePlanRows } from './ClientProfilePlanRows';

const mocks = vi.hoisted(() => ({
  assignment: { appliedAt: '2026-12-20T10:00:00.000Z', version: 3 } as { appliedAt: string; version: number } | null,
  navigate: vi.fn(),
  routine: { cycleDays: 4, name: 'rutina_1' } as { cycleDays: number; name: string } | null,
}));

vi.mock('../../../data/hooks/useRoutineAssignments', () => ({
  useRoutineAssignmentsQuery: () => ({
    data: mocks.assignment ? { pages: [{ items: [{ ...mocks.assignment, active: true }] }] } : { pages: [{ items: [] }] },
  }),
}));
vi.mock('../../../data/hooks/useClientRoutine', () => ({
  useClientRoutineQuery: () => ({ data: { routine: mocks.routine } }),
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, number | string>) =>
      params ? `${key} ${Object.values(params).join(' ')}` : key,
  }),
}));
vi.mock('../../../i18n/useFormatDate', () => ({ useFormatDate: () => (value: string) => value.slice(0, 10) }));
vi.mock('react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('../RoutineAssignmentHistory', () => ({
  RoutineAssignmentHistory: () => React.createElement('div', null, 'history-dialog'),
}));

beforeEach(() => {
  mocks.assignment = { appliedAt: '2026-12-20T10:00:00.000Z', version: 3 };
  mocks.routine = { cycleDays: 4, name: 'rutina_1' };
  mocks.navigate.mockReset();
});

it('renders client routine and history as plan rows with days, name, version and date', () => {
  const markup = renderToStaticMarkup(
    React.createElement(ClientProfilePlanRows, { clientId: 'ana', hasTrainingPlan: true }),
  );
  expect(markup).toContain('coach.clientRoutine.title');
  expect(markup).toContain('4');
  expect(markup).toContain('Rutina 1');
  expect(markup).toContain('routineVersions.history');
  expect(markup).toContain('coach.clientProfile.plan.historyMeta');
  expect(markup).toContain('3');
  expect(markup).toContain('2026-12-20');
  expect(markup).toContain('›');
});

it('keeps the history row and hides the client routine when no plan is assigned', () => {
  mocks.assignment = null;
  mocks.routine = null;
  const markup = renderToStaticMarkup(
    React.createElement(ClientProfilePlanRows, { clientId: 'ana', hasTrainingPlan: false }),
  );
  expect(markup).toContain('routineVersions.history');
  expect(markup).not.toContain('coach.clientRoutine.title');
});
