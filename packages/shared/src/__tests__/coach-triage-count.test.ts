import {
  categoryCount,
  splitIncidentsByAge,
  todayOpenCount,
  totalOpenCount,
  type TriageCountSource,
} from '../triage/coach-triage-count';

const now = new Date('2026-12-22T12:00:00.000Z');
const data: TriageCountSource = {
  chat: [{}],
  followups: [{}],
  incidents: [{ createdAt: '2026-12-08T12:00:00.000Z' }, { createdAt: '2026-10-27T12:00:00.000Z' }],
  nutrition: [{}, {}],
  wearableSignals: [{}],
};

describe('coach triage counts', () => {
  it('treats incidents older than 14 days as overdue', () => {
    const { overdue, recent } = splitIncidentsByAge(data.incidents, now);
    expect(recent).toHaveLength(1);
    expect(overdue).toEqual([{ createdAt: '2026-10-27T12:00:00.000Z' }]);
  });

  it('counts every visible queue once, overdue included', () => {
    expect(categoryCount(data, 'incidents', now)).toBe(1);
    expect(categoryCount(data, 'overdue', now)).toBe(1);
    expect(totalOpenCount(data, [], now)).toBe(7);
    expect(todayOpenCount(data, [], now)).toBe(6);
  });

  it('leaves folded queues out and tolerates a missing payload', () => {
    expect(totalOpenCount(data, ['overdue', 'nutrition'], now)).toBe(4);
    expect(totalOpenCount(undefined, [], now)).toBe(0);
  });
});
