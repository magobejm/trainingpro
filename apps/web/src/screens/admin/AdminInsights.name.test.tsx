// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { CoachMetricsTable } from './AdminInsights';

afterEach(cleanup);

const t = (key: string) => key;

it('shows the coach name as the main label and the email underneath', () => {
  render(
    <CoachMetricsTable
      coaches={[
        {
          activeClients: 4,
          adherencePercent: 80,
          archivedClients: 0,
          coachEmail: 'coach1@example.com',
          coachName: 'Laura Díaz',
          incidentResponseHours: null,
        },
      ]}
      t={t}
    />,
  );
  expect(screen.getByText('Laura Díaz')).toBeTruthy();
  expect(screen.getByText('coach1@example.com')).toBeTruthy();
});
