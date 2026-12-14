// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@trainerpro/ui';
import { CoachActions } from './CoachesScreen.modal';
import type { CoachView } from '../../data/hooks/useCoachesQuery';

afterEach(cleanup);

const coach: CoachView = {
  activeClientCount: 2,
  archivedAt: null,
  coachMembershipId: 'membership-1',
  email: 'coach.example@example.com',
  isActive: true,
  userId: 'user-1',
};

const t = (key: string) => key;

describe('CoachActions reset password', () => {
  it('offers a password reset from the coach actions', () => {
    const onReset = vi.fn();
    render(
      <ThemeProvider>
        <CoachActions
          coach={coach}
          onArchive={vi.fn()}
          onClientEmails={vi.fn()}
          onOpenChange={vi.fn()}
          onReset={onReset}
          onToggle={vi.fn()}
          t={t}
        />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByText('admin.coaches.actions'));
    fireEvent.click(screen.getByText('admin.coaches.resetPassword'));

    expect(onReset).toHaveBeenCalledWith(coach);
  });
});
