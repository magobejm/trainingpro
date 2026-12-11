import { describe, expect, it } from 'vitest';
import { clientStatusSummary } from './client-card-items';

const t = (key: string, options?: Record<string, number | string>) => (options ? `${key}:${JSON.stringify(options)}` : key);

describe('clientStatusSummary', () => {
  it('returns nothing without data', () => {
    expect(clientStatusSummary({ status: undefined }, t)).toBeUndefined();
    expect(clientStatusSummary({ status: { level: 'none', reasons: [] } }, t)).toBeUndefined();
  });

  it('shows the green label when everything is fine', () => {
    expect(clientStatusSummary({ status: { level: 'green', reasons: [] } }, t)).toEqual({
      text: 'coach.clients.status.green',
      tone: 'success',
    });
  });

  it('joins every reason on one visible line and keeps low adherence amber', () => {
    const summary = clientStatusSummary(
      {
        status: {
          level: 'amber',
          reasons: [
            { code: 'adherence_low', adherencePercent: 20 },
            { code: 'inactive', days: 21 },
          ],
        },
      },
      t,
    );
    expect(summary?.tone).toBe('warning');
    expect(summary?.text.split(' · ')).toHaveLength(2);
  });
});
