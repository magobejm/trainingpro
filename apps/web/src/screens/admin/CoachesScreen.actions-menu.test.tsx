// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@trainerpro/ui';
import { CoachActions, shouldOpenMenuUpward } from './CoachesScreen.modal';
import type { CoachView } from '../../data/hooks/useCoachesQuery';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const coach: CoachView = {
  activeClientCount: 2,
  archivedAt: null,
  coachMembershipId: 'membership-1',
  email: 'coach.example@example.com',
  isActive: true,
  userId: 'user-1',
};

const t = (key: string) => key;

function mockViewportAndTrigger(viewportHeight: number, triggerBottom: number): void {
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: viewportHeight });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    bottom: triggerBottom,
    height: 36,
    left: 1100,
    right: 1200,
    toJSON: () => ({}),
    top: triggerBottom - 36,
    width: 100,
    x: 1100,
    y: triggerBottom - 36,
  });
}

describe('shouldOpenMenuUpward (#279)', () => {
  it('opens upward near the bottom of a 1440x900 viewport and downward with ample space', () => {
    expect(shouldOpenMenuUpward({ triggerBottom: 800, viewportHeight: 900 })).toBe(true);
    expect(shouldOpenMenuUpward({ triggerBottom: 300, viewportHeight: 900 })).toBe(false);
    expect(shouldOpenMenuUpward({ triggerBottom: 704, viewportHeight: 900 })).toBe(false);
    expect(shouldOpenMenuUpward({ triggerBottom: 705, viewportHeight: 900 })).toBe(true);
    expect(shouldOpenMenuUpward({ isNearListEnd: true, triggerBottom: 0, viewportHeight: 0 })).toBe(true);
    expect(shouldOpenMenuUpward({ isNearListEnd: false, triggerBottom: 0, viewportHeight: 0 })).toBe(false);
  });
});

describe('CoachActions menu placement (#279)', () => {
  it('opens upward with all four actions clickable when near the bottom edge', () => {
    mockViewportAndTrigger(900, 820);
    const onArchive = vi.fn();
    render(
      <ThemeProvider>
        <CoachActions
          coach={coach}
          onArchive={onArchive}
          onClientEmails={vi.fn()}
          onOpenChange={vi.fn()}
          onReset={vi.fn()}
          onToggle={vi.fn()}
          t={t}
        />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByText('admin.coaches.actions'));
    expect(screen.getByTestId('coach-actions-menu-up')).toBeTruthy();
    expect(screen.getByText('admin.coaches.deactivate')).toBeTruthy();
    expect(screen.getByText('admin.coaches.clientEmails')).toBeTruthy();
    expect(screen.getByText('admin.coaches.resetPassword')).toBeTruthy();
    fireEvent.click(screen.getByText('admin.coaches.archive'));
    expect(onArchive).toHaveBeenCalledWith(coach);
  });

  it('opens downward when there is plenty of space below the trigger', () => {
    mockViewportAndTrigger(900, 300);
    render(
      <ThemeProvider>
        <CoachActions
          coach={coach}
          onArchive={vi.fn()}
          onClientEmails={vi.fn()}
          onOpenChange={vi.fn()}
          onReset={vi.fn()}
          onToggle={vi.fn()}
          t={t}
        />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByText('admin.coaches.actions'));
    expect(screen.getByTestId('coach-actions-menu-down')).toBeTruthy();
  });
});
