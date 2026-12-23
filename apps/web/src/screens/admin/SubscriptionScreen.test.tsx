// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider, ToastProvider } from '@trainerpro/ui';
import { SubscriptionScreen } from './SubscriptionScreen';

vi.mock('react-i18next', async (original) => ({
  ...(await original<typeof import('react-i18next')>()),
  useTranslation: () => ({ i18n: { language: 'es' }, t: (key: string) => key }),
}));
vi.mock('./AdminInsights', () => ({ BillingEstimateCard: () => null }));
vi.mock('../../data/hooks/useOrgSubscription', () => ({
  useOrgSubscriptionOccupancyQuery: () => ({
    data: { activeClientCount: 18, clientLimit: 20, organizationId: 'org' },
    isError: false,
    isPending: false,
  }),
  useUpdateOrgClientLimitMutation: () => ({ isError: false, isPending: false, mutate: vi.fn() }),
}));

afterEach(cleanup);

describe('SubscriptionScreen', () => {
  it('explains what an active client is', () => {
    render(
      <ThemeProvider>
        <ToastProvider dismissLabel={'x'}>
          <SubscriptionScreen />
        </ToastProvider>
      </ThemeProvider>,
    );

    expect(screen.getByText('admin.subscription.activeRule')).toBeTruthy();
  });
});
