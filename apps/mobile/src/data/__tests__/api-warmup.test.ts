import { setUnauthorizedHandler } from '../api-client';
import { resetApiWarmupForTests, WARMUP_COOLDOWN_MS, warmupApi } from '../api-warmup';

const originalFetch = global.fetch;
const originalNavigator = (globalThis as { navigator?: { onLine?: boolean } }).navigator;

beforeEach(() => {
  resetApiWarmupForTests();
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
  global.fetch = originalFetch;
  setUnauthorizedHandler(null);
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: originalNavigator });
});

describe('warmupApi (#221)', () => {
  it('sends a single unauthenticated GET /health/ready and deduplicates within cooldown', async () => {
    const mockFetch = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    global.fetch = mockFetch as unknown as typeof fetch;

    const first = await warmupApi({ baseUrl: 'https://api.example.com', now: () => 1_000 });
    const second = await warmupApi({ baseUrl: 'https://api.example.com', now: () => 1_000 + WARMUP_COOLDOWN_MS - 1 });
    const third = await warmupApi({ baseUrl: 'https://api.example.com', now: () => 1_000 + WARMUP_COOLDOWN_MS });

    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(third).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.example.com/health/ready',
      expect.objectContaining({ method: 'GET' }),
    );
    const callInit = mockFetch.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(callInit?.headers).toBeUndefined();
  });

  it('skips warmup when offline', async () => {
    const mockFetch = jest.fn();
    global.fetch = mockFetch as unknown as typeof fetch;
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: false } });

    expect(await warmupApi({ baseUrl: 'https://api.example.com', now: () => 1_000 })).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('swallows 503, network errors, and 401 without calling unauthorized handler', async () => {
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);

    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 }) as unknown as typeof fetch;
    expect(await warmupApi({ baseUrl: 'https://api.example.com', now: () => 1_000 })).toBe(false);

    resetApiWarmupForTests();
    global.fetch = jest.fn().mockRejectedValue(new Error('network down')) as unknown as typeof fetch;
    expect(await warmupApi({ baseUrl: 'https://api.example.com', now: () => 2_000 })).toBe(false);

    resetApiWarmupForTests();
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 }) as unknown as typeof fetch;
    expect(await warmupApi({ baseUrl: 'https://api.example.com', now: () => 3_000 })).toBe(false);

    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('aborts silently when the warmup request exceeds timeout', async () => {
    const mockFetch = jest.fn((_url: string, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
      });
    });
    global.fetch = mockFetch as unknown as typeof fetch;

    const pending = warmupApi({ baseUrl: 'https://api.example.com', now: () => 5_000 });
    jest.advanceTimersByTime(12_000);
    expect(await pending).toBe(false);
  });
});
