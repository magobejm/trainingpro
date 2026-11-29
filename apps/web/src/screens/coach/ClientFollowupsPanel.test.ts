import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { ClientFollowupsPanel } from './ClientFollowupsPanel';
import { categoryCount, totalOpenCount, type Triage } from './coach-triage.sections';

const mocks = vi.hoisted(() => ({
  complete: vi.fn(),
  create: vi.fn(),
  retry: vi.fn(),
  buttons: [] as Array<{ label: string; disabled?: boolean; onPress: () => void }>,
  rows: [{ id: 'task', clientId: 'ana', note: 'Revisar la rutina', dueDate: '2026-12-04', completedAt: null }],
}));
vi.mock('../../data/hooks/useClientFollowups', () => ({
  useClientFollowups: () => ({ query: { data: mocks.rows, refetch: mocks.retry }, create: { mutate: mocks.create } }),
  useCompleteClientFollowup: () => ({ mutate: mocks.complete }),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('../../i18n/useFormatDate', () => ({ useFormatDate: () => (value: string) => value }));
vi.mock('@trainerpro/ui', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@trainerpro/ui')>();
  return {
    ...actual,
    Button: (props: { label: string; disabled?: boolean; onPress: () => void }) => {
      mocks.buttons.push(props);
      return React.createElement('button', { disabled: props.disabled }, props.label);
    },
  };
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.buttons.length = 0;
});

it('shows the client’s follow-ups without creating anything when opening the profile', () => {
  expect(renderToStaticMarkup(React.createElement(ClientFollowupsPanel, { clientId: 'ana' }))).toContain(
    'Revisar la rutina',
  );
  expect(mocks.create).not.toHaveBeenCalled();
  expect(mocks.complete).not.toHaveBeenCalled();
  mocks.buttons.find((button) => button.label === 'followups.complete')!.onPress();
  expect(mocks.complete).toHaveBeenCalledWith({ clientId: 'ana', id: 'task' });
});

it('counts due follow-ups and tolerates older API responses', () => {
  const due = { followups: mocks.rows.map((row) => ({ ...row, name: 'Ana' })) } as Triage;
  expect(categoryCount(due, 'followups')).toBe(1);
  expect(totalOpenCount(due, [])).toBe(1);
  expect(categoryCount({} as Triage, 'followups')).toBe(0);
  expect(totalOpenCount(due, ['followups'])).toBe(0);
});
