import { coachHomePendingCount } from '../coach-home-day';
import type { Triage } from '../../../features/coach/coach-triage-model';

const now = new Date('2026-12-22T12:00:00.000Z');

function triage(overrides: Partial<Triage> = {}): Triage {
  return {
    adherence: [],
    calls: [],
    chat: [],
    collapsed: [],
    incidents: [],
    mood: [],
    nutrition: [],
    reports: [],
    routines: [],
    wearableSignals: [],
    ...overrides,
  };
}

describe('coach home pending count', () => {
  it('counts a 56-day incident once, as overdue, and skips folded queues', () => {
    const data = triage({
      collapsed: ['nutrition'],
      incidents: [
        { clientId: 'a', id: 'old', name: 'Ana', severity: 'HIGH', createdAt: '2026-10-27T12:00:00.000Z' },
        { clientId: 'b', id: 'new', name: 'Leo', severity: 'LOW', createdAt: '2026-12-20T12:00:00.000Z' },
      ],
      nutrition: [{ clientId: 'n1', name: 'Nutrición' }],
      followups: [{ clientId: 'f1', dueDate: '2026-12-22', id: 'fu-1', name: 'Seguimiento', note: '' }],
    });
    expect(coachHomePendingCount(data, now)).toBe(3);
  });
});
