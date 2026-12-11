// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CoachMetricsTable, visibleCoachMetrics } from './AdminInsights';

afterEach(cleanup);

const t = (key: string, options?: Record<string, unknown>) => (options ? `${key}:${JSON.stringify(options)}` : key);

const visible = {
  activeClients: 18,
  adherencePercent: 80.4,
  archivedClients: 1,
  coachEmail: 'coach1@example.com',
  incidentResponseHours: null,
};
const hidden = { ...visible, activeClients: null, adherencePercent: null, coachEmail: 'pequeno@example.com' };

describe('visibleCoachMetrics', () => {
  it('drops coaches whose counts are hidden', () => {
    expect(visibleCoachMetrics([visible, hidden]).map((coach) => coach.coachEmail)).toEqual(['coach1@example.com']);
  });

  it('returns nothing when every coach is hidden', () => {
    expect(visibleCoachMetrics([hidden])).toEqual([]);
  });

  it('keeps a coach with zero active clients', () => {
    const empty = { ...visible, activeClients: 0, adherencePercent: 0, coachEmail: 'vacio@example.com' };
    expect(visibleCoachMetrics([empty, hidden]).map((coach) => coach.coachEmail)).toEqual(['vacio@example.com']);
  });

  it('keeps a coach with fewer than three clients', () => {
    const small = { ...visible, activeClients: 1, adherencePercent: 100, coachEmail: 'uno@example.com' };
    expect(visibleCoachMetrics([small, visible]).map((coach) => coach.coachEmail)).toEqual([
      'uno@example.com',
      'coach1@example.com',
    ]);
  });
});

describe('CoachMetricsTable', () => {
  it('names active clients and adherence in their own columns', () => {
    render(<CoachMetricsTable coaches={[visible]} t={t} />);
    expect(screen.getByText('admin.metrics.active')).toBeTruthy();
    expect(screen.getByText('admin.metrics.adherence')).toBeTruthy();
    expect(screen.getByText('18')).toBeTruthy();
    expect(screen.getByText('admin.metrics.adherenceValue:{"percent":80}')).toBeTruthy();
    cleanup();
    const missing = { ...visible, adherencePercent: null, coachEmail: 'sin-informes@example.com' };
    render(<CoachMetricsTable coaches={[missing]} t={t} />);
    expect(screen.getByText('admin.metrics.adherenceValue:{"percent":0}')).toBeTruthy();
    expect(screen.queryByText('admin.metrics.hidden')).toBeNull();
    expect(screen.queryByText(/·/)).toBeNull();
  });
});
