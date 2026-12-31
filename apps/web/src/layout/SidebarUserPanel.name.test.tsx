// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('../data/hooks/useUserSettings', () => ({
  useUserSettings: () => ({
    avatarUrl: '',
    displayName: 'Administrador',
    saveSettings: vi.fn(),
    settings: { avatarUrl: null, email: 'admin@example.com', firstName: '', lastName: '' },
  }),
}));
vi.mock('../data/hooks/useOnboarding', () => ({ useRefreshOnboardingAfterMutation: () => undefined }));
vi.mock('./AppearanceSettings', () => ({ AppearanceSettings: () => null }));
vi.mock('../components/OnboardingGuide', () => ({ OnboardingUserEntry: () => null }));
vi.mock('../screens/auth/PasswordChangeForm', () => ({ PasswordChangeForm: () => null }));

import { SidebarUserPanel } from './SidebarUserPanel';

afterEach(cleanup);

it('keeps the settings control as an icon so the admin name fits', () => {
  const email = 'admin@example.com';
  const roleLabel = 'Administrador';
  render(<SidebarUserPanel email={email} fallbackName={roleLabel} roleLabel={roleLabel} t={(key) => key} />);
  expect(screen.getByText('Administrador')).toBeTruthy();
  expect(screen.queryByText('app.nav.settings')).toBeNull();
  expect(screen.getByLabelText('app.nav.settings')).toBeTruthy();
});
