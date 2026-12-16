// @vitest-environment jsdom
import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@trainerpro/ui';
import { ArchivedCoachActions, CoachActions, CoachClientEmailsModal } from './CoachesScreen.modal';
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

const emails = ['ada@example.com', 'bea@example.com'];
const hiddenProfile = ['Ada Lovelace', 'Plan fuerza', 'secret-password'];
const t = (key: string) => key;

describe('coach client emails', () => {
  it('opens a list of email addresses from the active coach actions', () => {
    render(
      <ThemeProvider>
        <EmailListHarness emails={emails} />
      </ThemeProvider>,
    );

    expect(screen.queryByText('ada@example.com')).toBeNull();
    fireEvent.click(screen.getByText('admin.coaches.actions'));
    fireEvent.click(screen.getByText('admin.coaches.clientEmails'));

    expect(screen.getByText('ada@example.com')).toBeTruthy();
    expect(screen.getByText('bea@example.com')).toBeTruthy();
    for (const hidden of hiddenProfile) {
      expect(screen.queryByText(hidden)).toBeNull();
    }
  });

  it('opens the same email-only list from an archived coach', () => {
    render(
      <ThemeProvider>
        <EmailListHarness archived emails={emails} />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByText('admin.coaches.clientEmails'));

    expect(screen.getByText('ada@example.com')).toBeTruthy();
    expect(screen.getByText('bea@example.com')).toBeTruthy();
    for (const hidden of hiddenProfile) {
      expect(screen.queryByText(hidden)).toBeNull();
    }
  });

  it('shows an empty state when the coach has no active clients', () => {
    render(
      <ThemeProvider>
        <EmailListHarness archived emails={[]} />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByText('admin.coaches.clientEmails'));

    expect(screen.getByText('admin.coaches.clientEmailsModal.empty')).toBeTruthy();
    expect(screen.queryByText('ada@example.com')).toBeNull();
  });
});

function EmailListHarness(props: { archived?: boolean; emails: string[] }): React.JSX.Element {
  const [open, setOpen] = useState(false);
  return (
    <>
      {props.archived ? (
        <ArchivedCoachActions
          coach={coach}
          onClientEmails={() => setOpen(true)}
          onReset={vi.fn()}
          onRestore={vi.fn()}
          t={t}
        />
      ) : (
        <CoachActions
          coach={coach}
          onArchive={vi.fn()}
          onClientEmails={() => setOpen(true)}
          onOpenChange={vi.fn()}
          onReset={vi.fn()}
          onToggle={vi.fn()}
          t={t}
        />
      )}
      <CoachClientEmailsModal
        coach={open ? coach : null}
        emails={props.emails}
        error={null}
        isError={false}
        isLoading={false}
        onClose={() => setOpen(false)}
        onRetry={vi.fn()}
        t={t}
      />
    </>
  );
}
