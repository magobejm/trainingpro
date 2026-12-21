import { latestCompletedSession } from '../../src/modules/coach-home/latest-completed-session';

describe('latestCompletedSession', () => {
  it('keeps the newest finished session of each client', () => {
    const latest = latestCompletedSession([
      { clientId: 'c1', finishedAt: new Date('2026-10-01T10:00:00.000Z'), id: 'old' },
      { clientId: 'c1', finishedAt: new Date('2026-10-06T10:00:00.000Z'), id: 'new' },
      { clientId: 'c2', finishedAt: new Date('2026-07-23T10:00:00.000Z'), id: 'only' },
    ]);
    expect(latest.get('c1')).toEqual({ finishedAt: new Date('2026-10-06T10:00:00.000Z'), id: 'new' });
    expect(latest.get('c2')?.id).toBe('only');
  });
});
