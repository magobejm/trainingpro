import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const refreshSessionMock = vi.fn();

vi.mock('./supabase-client', () => ({
  createSupabaseClient: () => ({
    auth: {
      refreshSession: refreshSessionMock,
    },
  }),
}));

const { createApiClient, resetRefreshStateForTests, UNAUTHORIZED_EVENT, UnauthorizedApiError } =
  await import('./api-client');
const { useAuthStore } = await import('../store/auth.store');

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json', ...headers },
    status,
  });
}

let dispatchSpy: ReturnType<typeof vi.fn>;
let fetchSpy: ReturnType<typeof vi.fn>;

beforeEach(() => {
  resetRefreshStateForTests();
  useAuthStore.getState().clearSession();
  useAuthStore.setState({ accessToken: 'expired-token', activeRole: 'coach' });
  dispatchSpy = vi.fn();
  fetchSpy = vi.fn();
  vi.stubGlobal('dispatchEvent', dispatchSpy);
  vi.stubGlobal('fetch', fetchSpy);
});

afterEach(() => {
  resetRefreshStateForTests();
  useAuthStore.getState().clearSession();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('createApiClient 401 refresh-and-retry', () => {
  it('shares one refreshSession call across concurrent 401s, updates store, and retries once', async () => {
    let resolveRefresh!: (value: { data: { session: { access_token: string } | null }; error: null }) => void;
    refreshSessionMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
    );
    fetchSpy.mockImplementation((_url: string, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      if (headers.Authorization === 'Bearer expired-token') {
        return Promise.resolve(jsonResponse(401, { message: 'jwt expired' }));
      }
      return Promise.resolve(jsonResponse(200, { ok: true, token: headers.Authorization }));
    });

    const client = createApiClient({ accessToken: 'expired-token', activeRole: 'coach', baseUrl: 'http://api.test' });
    const reqA = client.get<{ ok: boolean; token: string }>('/clients');
    const reqB = client.get<{ ok: boolean; token: string }>('/notes');

    await vi.waitFor(() => expect(refreshSessionMock).toHaveBeenCalledTimes(1));
    resolveRefresh({ data: { session: { access_token: 'fresh-token' } }, error: null });

    const [resA, resB] = await Promise.all([reqA, reqB]);
    expect(resA).toEqual({ ok: true, token: 'Bearer fresh-token' });
    expect(resB).toEqual({ ok: true, token: 'Bearer fresh-token' });
    expect(useAuthStore.getState().accessToken).toBe('fresh-token');
    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(fetchSpy).toHaveBeenCalledTimes(4);
  });

  it('emits UNAUTHORIZED_EVENT once when refresh fails and does not loop', async () => {
    refreshSessionMock.mockResolvedValue({ data: { session: null }, error: new Error('refresh failed') });
    fetchSpy.mockResolvedValue(jsonResponse(401, { message: 'Unauthorized' }));

    const client = createApiClient({ accessToken: 'expired-token', activeRole: 'coach', baseUrl: 'http://api.test' });
    await expect(client.get('/clients')).rejects.toBeInstanceOf(UnauthorizedApiError);

    expect(refreshSessionMock).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(dispatchSpy).toHaveBeenCalledTimes(1);
    expect((dispatchSpy.mock.calls[0]?.[0] as Event).type).toBe(UNAUTHORIZED_EVENT);
  });

  it('emits UNAUTHORIZED_EVENT once when retried request still returns 401', async () => {
    refreshSessionMock.mockResolvedValue({ data: { session: { access_token: 'fresh-token' } }, error: null });
    fetchSpy.mockImplementation(() => Promise.resolve(jsonResponse(401, { message: 'Still unauthorized' })));

    const client = createApiClient({ accessToken: 'expired-token', activeRole: 'coach', baseUrl: 'http://api.test' });
    await expect(client.get('/clients')).rejects.toBeInstanceOf(UnauthorizedApiError);

    expect(refreshSessionMock).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(dispatchSpy).toHaveBeenCalledTimes(1);
  });

  it('respects suppressUnauthorizedEvent when rejecting a 401', async () => {
    refreshSessionMock.mockResolvedValue({ data: { session: null }, error: null });
    fetchSpy.mockResolvedValue(jsonResponse(401, { message: 'Unauthorized' }));

    const client = createApiClient({
      accessToken: 'expired-token',
      activeRole: 'coach',
      baseUrl: 'http://api.test',
      suppressUnauthorizedEvent: true,
    });
    await expect(client.get('/clients')).rejects.toBeInstanceOf(UnauthorizedApiError);
    expect(dispatchSpy).not.toHaveBeenCalled();
  });

  it('getBlob refreshes and retries on 401 and returns blob plus content-disposition', async () => {
    refreshSessionMock.mockResolvedValue({ data: { session: { access_token: 'fresh-token' } }, error: null });
    fetchSpy.mockImplementation((_url: string, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      if (headers.Authorization === 'Bearer expired-token') {
        return Promise.resolve(jsonResponse(401, { message: 'jwt expired' }));
      }
      return Promise.resolve(
        new Response('pdf-bytes', {
          headers: {
            'Content-Disposition': 'attachment; filename="report.pdf"',
            'Content-Type': 'application/pdf',
          },
          status: 200,
        }),
      );
    });

    const client = createApiClient({ accessToken: 'expired-token', activeRole: 'coach', baseUrl: 'http://api.test' });
    const result = await client.getBlob('/reports/export/pdf', { clientId: 'c1' });

    expect(result.contentDisposition).toBe('attachment; filename="report.pdf"');
    expect(await result.blob.text()).toBe('pdf-bytes');
    expect(refreshSessionMock).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(dispatchSpy).not.toHaveBeenCalled();
  });
});
