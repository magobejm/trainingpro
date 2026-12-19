import {
  beginStartupTrace,
  ensureStartupTrace,
  finishStartupTrace,
  getStartupTraceSnapshotForTests,
  markStartupStep,
  resetStartupMetricsForTests,
  resolveStartupCacheHit,
} from '../startup-metrics';

afterEach(() => {
  resetStartupMetricsForTests();
});

describe('startup-metrics lifecycle and idempotency (#218)', () => {
  it('records each step and finishes once per trace', () => {
    let time = 100;
    const addBreadcrumb = jest.fn();
    const captureMessage = jest.fn();
    resetStartupMetricsForTests({
      clock: () => time,
      dsn: () => 'https://example@sentry.io/1',
      isDev: () => true,
      random: () => 0,
      sentry: { addBreadcrumb, captureMessage },
    });

    beginStartupTrace('fresh_login');
    time = 250;
    markStartupStep('supabase_token', { durationMs: 150 });
    time = 400;
    markStartupStep('supabase_token', { durationMs: 300 });
    time = 520;
    finishStartupTrace({ cacheHit: 'miss', role: 'client', screen: 'client_home' });
    time = 800;
    finishStartupTrace({ cacheHit: 'fresh', role: 'client', screen: 'client_home' });

    const snapshot = getStartupTraceSnapshotForTests();
    expect(snapshot?.kind).toBe('fresh_login');
    expect(snapshot?.finished).toBe(true);
    expect(snapshot?.totalMs).toBe(420);
    expect(snapshot?.marks.supabase_token).toEqual({ attrs: { durationMs: 150 }, elapsedMs: 150 });
    expect(addBreadcrumb).toHaveBeenCalledTimes(1);
    expect(captureMessage).toHaveBeenCalledTimes(1);
    expect(captureMessage).toHaveBeenCalledWith(
      'startup.trace',
      expect.objectContaining({
        level: 'info',
        tags: {
          cache_hit: 'miss',
          role: 'client',
          screen: 'client_home',
          startup_kind: 'fresh_login',
        },
      }),
    );
  });

  it('distinguishes fresh_login and warm_reopen without overwriting an active trace', () => {
    let time = 10;
    resetStartupMetricsForTests({ clock: () => time, dsn: () => '', sentry: null });

    beginStartupTrace('fresh_login');
    time = 50;
    ensureStartupTrace('warm_reopen');
    expect(getStartupTraceSnapshotForTests()?.kind).toBe('fresh_login');

    finishStartupTrace({ cacheHit: 'fresh', role: 'coach', screen: 'coach_home' });
    ensureStartupTrace('warm_reopen');
    expect(getStartupTraceSnapshotForTests()?.kind).toBe('warm_reopen');
    expect(getStartupTraceSnapshotForTests()?.finished).toBe(false);
  });

  it('is a safe no-op when Sentry DSN is empty', () => {
    resetStartupMetricsForTests({ dsn: () => '' });
    expect(() => {
      beginStartupTrace('warm_reopen');
      markStartupStep('cache_restore_start');
      markStartupStep('cache_restore_done', { bytes: 1024, planDaysCount: 2, queryCount: 5 });
      finishStartupTrace({ cacheHit: 'stale', role: 'client', screen: 'client_home' });
    }).not.toThrow();
    expect(getStartupTraceSnapshotForTests()?.marks.cache_restore_done?.attrs).toEqual({
      bytes: 1024,
      planDaysCount: 2,
      queryCount: 5,
    });
  });
});

describe('startup-metrics cache hit and sampling (#218)', () => {
  it('computes cache_hit states cleanly', () => {
    expect(
      resolveStartupCacheHit([
        { isFetchedAfterMount: false, isStale: false },
        { isFetchedAfterMount: false, isStale: false },
      ]),
    ).toBe('fresh');
    expect(
      resolveStartupCacheHit([
        { isFetchedAfterMount: false, isStale: true },
        { isFetchedAfterMount: false, isStale: false },
      ]),
    ).toBe('stale');
    expect(
      resolveStartupCacheHit([
        { isFetchedAfterMount: false, isStale: false },
        { isFetchedAfterMount: true, isStale: false },
      ]),
    ).toBe('miss');
  });

  it('respects production sampling rate', () => {
    const captureMessage = jest.fn();
    resetStartupMetricsForTests({
      clock: () => 0,
      dsn: () => 'https://example@sentry.io/1',
      isDev: () => false,
      random: () => 0.9,
      sentry: { captureMessage },
    });

    beginStartupTrace('warm_reopen');
    finishStartupTrace({ cacheHit: 'fresh', role: 'client', screen: 'client_home' });
    expect(captureMessage).not.toHaveBeenCalled();
  });
});
