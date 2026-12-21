export type StartupKind = 'fresh_login' | 'warm_reopen';
export type StartupRole = 'admin' | 'client' | 'coach';
export type StartupCacheHit = 'fresh' | 'miss' | 'stale';

export type StartupMetricValue = boolean | number | string;
export type StartupMetricAttrs = Record<string, StartupMetricValue>;

export type StartupMark = {
  attrs?: StartupMetricAttrs;
  elapsedMs: number;
};

export type StartupTraceSnapshot = {
  finished: boolean;
  kind: StartupKind;
  marks: Record<string, StartupMark>;
  startedAt: number;
  totalMs: number | null;
};

type SentryLike = {
  addBreadcrumb?: (breadcrumb: { category: string; data?: StartupMetricAttrs; level?: string; message: string }) => void;
  captureMessage?: (
    message: string,
    context?: { contexts?: Record<string, unknown>; level?: string; tags?: Record<string, string> },
  ) => void;
};

type MetricsDeps = {
  clock?: () => number;
  dsn?: () => string;
  isDev?: () => boolean;
  random?: () => number;
  sentry?: SentryLike | null;
};

const PROD_SAMPLE_RATE = 0.1;

let activeTrace: StartupTraceSnapshot | null = null;
let overrideDeps: MetricsDeps | null = null;
let cachedSentry: SentryLike | null | undefined;

function nowMs(): number {
  if (overrideDeps?.clock) return overrideDeps.clock();
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

function readDsn(): string {
  if (overrideDeps?.dsn) return overrideDeps.dsn().trim();
  return process.env.EXPO_PUBLIC_SENTRY_DSN?.trim() ?? '';
}

function readIsDev(): boolean {
  if (overrideDeps?.isDev) return overrideDeps.isDev();
  return typeof __DEV__ !== 'undefined' && __DEV__;
}

function readRandom(): number {
  if (overrideDeps?.random) return overrideDeps.random();
  return Math.random();
}

function loadSentry(): SentryLike | null {
  if (overrideDeps && 'sentry' in overrideDeps) return overrideDeps.sentry ?? null;
  if (!readDsn()) return null;
  if (cachedSentry !== undefined) return cachedSentry;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy load keeps Node Jest suites isolated
    cachedSentry = require('@sentry/react-native') as SentryLike;
  } catch {
    cachedSentry = null;
  }
  return cachedSentry;
}

function roundMs(value: number): number {
  return Math.max(0, Math.round(value));
}

function sanitizeAttrs(attrs?: StartupMetricAttrs): StartupMetricAttrs | undefined {
  if (!attrs) return undefined;
  const clean: StartupMetricAttrs = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (typeof value === 'number' && Number.isFinite(value)) clean[key] = value;
    else if (typeof value === 'boolean' || typeof value === 'string') clean[key] = value;
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

export function beginStartupTrace(kind: StartupKind): void {
  activeTrace = {
    finished: false,
    kind,
    marks: {},
    startedAt: nowMs(),
    totalMs: null,
  };
}

export function ensureStartupTrace(kind: StartupKind): void {
  if (!activeTrace || activeTrace.finished) {
    beginStartupTrace(kind);
  }
}

export function markStartupStep(name: string, attrs?: StartupMetricAttrs): void {
  if (!activeTrace || activeTrace.finished || activeTrace.marks[name]) return;
  const elapsedMs = roundMs(nowMs() - activeTrace.startedAt);
  const cleanAttrs = sanitizeAttrs(attrs);
  activeTrace.marks[name] = cleanAttrs ? { attrs: cleanAttrs, elapsedMs } : { elapsedMs };

  const sentry = loadSentry();
  if (!sentry?.addBreadcrumb) return;
  try {
    sentry.addBreadcrumb({
      category: 'startup',
      data: { elapsedMs, startup_kind: activeTrace.kind, ...(cleanAttrs ?? {}) },
      level: 'info',
      message: name,
    });
  } catch {
    // Metrics must never break startup.
  }
}

export function finishStartupTrace(attrs: { cacheHit: StartupCacheHit; role: StartupRole; screen: string }): void {
  if (!activeTrace || activeTrace.finished) return;
  const totalMs = roundMs(nowMs() - activeTrace.startedAt);
  activeTrace.finished = true;
  activeTrace.totalMs = totalMs;

  const sampleRate = readIsDev() ? 1 : PROD_SAMPLE_RATE;
  if (readRandom() > sampleRate) return;

  const sentry = loadSentry();
  if (!sentry?.captureMessage) return;
  try {
    sentry.captureMessage('startup.trace', {
      contexts: {
        startup: {
          marks: activeTrace.marks,
          screen: attrs.screen,
          totalMs,
        },
      },
      level: 'info',
      tags: {
        cache_hit: attrs.cacheHit,
        role: attrs.role,
        screen: attrs.screen,
        startup_kind: activeTrace.kind,
      },
    });
  } catch {
    // Metrics must never break startup.
  }
}

export function resolveStartupCacheHit(
  queries: ReadonlyArray<{ isFetchedAfterMount: boolean; isStale: boolean }>,
): StartupCacheHit {
  if (queries.every((query) => !query.isFetchedAfterMount)) {
    return queries.some((query) => query.isStale) ? 'stale' : 'fresh';
  }
  return 'miss';
}

export function getStartupTraceSnapshotForTests(): StartupTraceSnapshot | null {
  if (!activeTrace) return null;
  return {
    ...activeTrace,
    marks: { ...activeTrace.marks },
  };
}

export function resetStartupMetricsForTests(deps?: MetricsDeps): void {
  activeTrace = null;
  overrideDeps = deps ?? null;
  cachedSentry = undefined;
}
