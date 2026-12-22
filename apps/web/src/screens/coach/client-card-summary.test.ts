import { describe, expect, it } from 'vitest';
import { clientCardStatus, clientLastSessionLabel, clientNextActionLabel } from './client-card-summary';

const t = (key: string, options?: Record<string, number | string>) => (options ? `${key}:${JSON.stringify(options)}` : key);

describe('client card summary', () => {
  it('shows the last session date, or that the client has not trained yet', () => {
    expect(clientLastSessionLabel({ lastActivityAt: '2026-12-18T10:00:00.000Z' }, t, 'es')).toContain('18');
    expect(clientLastSessionLabel({ lastActivityAt: null }, t, 'es')).toBe('coach.clients.status.reason.inactiveNever');
  });

  it('names the next action instead of repeating that a plan is assigned', () => {
    expect(
      clientNextActionLabel(
        { status: { level: 'amber', reasons: [{ code: 'adherence_low', adherencePercent: 17 }] }, trainingPlanId: 'plan-1' },
        t,
      ),
    ).toBe('coach.clients.card.next.reviewAdherence');
    expect(clientNextActionLabel({ status: { level: 'none', reasons: [] }, trainingPlanId: null }, t)).toBe(
      'coach.clients.card.next.assignPlan',
    );
    expect(
      clientNextActionLabel(
        { status: { level: 'amber', reasons: [{ code: 'inactive', days: 42 }] }, trainingPlanId: 'plan-1' },
        t,
      ),
    ).toBe('coach.clients.card.next.reviewSession');
  });

  it('does not repeat that the client has not trained yet beside the last-session line', () => {
    expect(
      clientCardStatus({
        lastActivityAt: null,
        status: { level: 'amber', reasons: [{ code: 'inactive' }] },
      }),
    ).toEqual({ level: 'none', reasons: [] });
  });
});
