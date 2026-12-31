// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider, ToastProvider } from '@trainerpro/ui';
import { CoachesScreen } from './CoachesScreen';

const { createMutate } = vi.hoisted(() => ({ createMutate: vi.fn() }));
const idle = { isPending: false, mutate: vi.fn() };

vi.mock('react-i18next', async (original) => ({
  ...(await original<typeof import('react-i18next')>()),
  useTranslation: () => ({ i18n: { language: 'es' }, t: (key: string) => key }),
}));
vi.mock('./AdminInsights', () => ({ CoachMetricsCard: () => null }));
vi.mock('./useCoachClientEmails', () => ({
  useCoachClientEmails: () => ({ clientEmails: [], pendingEmails: null, setPendingEmails: vi.fn() }),
}));
vi.mock('../../data/hooks/useCoachMutations', () => ({
  useArchiveCoachMutation: () => idle,
  useCreateCoachMutation: () => ({ isPending: false, mutate: createMutate }),
  useResetCoachPasswordMutation: () => idle,
  useRestoreCoachMutation: () => idle,
  useToggleCoachMutation: () => idle,
}));
vi.mock('../../data/hooks/useCoachesQuery', () => {
  const base = { activeClientCount: 1, archivedAt: null, isActive: true };
  const data = [
    { ...base, coachMembershipId: 'm1', email: 'x1@example.com', firstName: 'Ana', lastName: 'Ruiz', userId: 'u1' },
    { ...base, coachMembershipId: 'm2', email: 'qa.coach@example.com', firstName: null, lastName: null, userId: 'u2' },
  ];
  const query = { data, error: null, isError: false, isLoading: false, refetch: vi.fn() };
  return { useArchivedCoachesQuery: () => ({ ...query, data: [] }), useCoachesQuery: () => query };
});

afterEach(cleanup);

function renderScreen(): void {
  render(
    <ThemeProvider>
      <ToastProvider dismissLabel={'x'}>
        <CoachesScreen />
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('CoachesScreen coach names', () => {
  it('shows the stored name and falls back to the email', () => {
    renderScreen();

    expect(screen.getByText('Ana Ruiz')).toBeTruthy();
    expect(screen.getByText('Qa Coach')).toBeTruthy();
  });

  it('asks for first name and email, with an optional last name', () => {
    renderScreen();
    fireEvent.click(screen.getByText('admin.coaches.create'));
    const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

    type('admin.coaches.createModal.emailPlaceholder', 'new@example.com');
    fireEvent.click(screen.getByText('admin.coaches.createModal.submit'));
    expect(createMutate).not.toHaveBeenCalled();

    type('admin.coaches.createModal.firstName', 'Luis');
    type('admin.coaches.createModal.lastName', 'Gil');
    fireEvent.click(screen.getByText('admin.coaches.createModal.submit'));

    expect(createMutate).toHaveBeenCalledWith(
      { email: 'new@example.com', firstName: 'Luis', lastName: 'Gil' },
      expect.anything(),
    );
  });
});
