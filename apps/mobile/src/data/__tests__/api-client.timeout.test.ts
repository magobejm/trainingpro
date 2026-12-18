import { createApiClient } from '../api-client';

describe('api client timeout', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.useRealTimers();
  });

  it('aborts a request that exceeds the default timeout', async () => {
    jest.useFakeTimers();
    global.fetch = hangingFetch() as unknown as typeof fetch;
    const pending = createApiClient({
      activeRole: 'client',
      baseUrl: 'http://localhost:8080',
    }).get('/clients/me');
    const assertion = expect(pending).rejects.toMatchObject({ message: 'Request timed out' });
    await jest.advanceTimersByTimeAsync(15_000);
    await assertion;
  });

  it('uses the timeout configured on the client', async () => {
    jest.useFakeTimers();
    global.fetch = hangingFetch() as unknown as typeof fetch;
    const pending = createApiClient({
      activeRole: 'coach',
      baseUrl: 'http://localhost:8080',
      timeoutMs: 40,
    }).get('/clients');
    const assertion = expect(pending).rejects.toMatchObject({ message: 'Request timed out' });
    await jest.advanceTimersByTimeAsync(40);
    await assertion;
  });

  it('still honours a caller cancellation signal', async () => {
    const controller = new AbortController();
    global.fetch = hangingFetch() as unknown as typeof fetch;
    const pending = createApiClient({
      activeRole: 'client',
      baseUrl: 'http://localhost:8080',
      signal: controller.signal,
      timeoutMs: 5_000,
    }).get('/clients/me');
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });
});

function hangingFetch(): jest.Mock {
  return jest.fn((_url: string, init?: { signal?: AbortSignal }) => {
    return new Promise((_resolve, reject) => {
      const signal = init?.signal;
      if (!signal) return;
      if (signal.aborted) {
        reject(abortError());
        return;
      }
      signal.addEventListener('abort', () => reject(abortError()));
    });
  });
}

function abortError(): Error {
  const error = new Error('Aborted');
  error.name = 'AbortError';
  return error;
}
