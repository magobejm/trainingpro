import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const captured = vi.hoisted(() => ({ options: {} as Record<string, unknown> }));
const getMock = vi.hoisted(() => vi.fn());
const createApiClientMock = vi.hoisted(() => vi.fn(() => ({ get: getMock })));
const authState = vi.hoisted(() => ({
  accessToken: null as string | null,
  activeRole: 'coach' as 'admin' | 'coach' | 'client' | null,
  setAvailableRoles: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: (options: Record<string, unknown>) => {
    captured.options = options;
    return { data: undefined };
  },
}));

vi.mock('../../store/auth.store', () => ({
  useAuthStore: (selector: (state: typeof authState) => unknown) => selector(authState),
}));

vi.mock('../api-client', async () => {
  const actual = await vi.importActual<typeof import('../api-client')>('../api-client');
  return {
    ...actual,
    createApiClient: createApiClientMock,
  };
});

const { UnauthorizedApiError } = await import('../api-client');
const { fetchMeProfile, useMeQuery } = await import('./useMeQuery');

function createJwt(sub: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub })).toString('base64url');
  return `${header}.${payload}.signature`;
}

function Probe() {
  useMeQuery();
  return null;
}

describe('useMeQuery and fetchMeProfile (#219)', () => {
  beforeEach(() => {
    getMock.mockReset();
    createApiClientMock.mockClear();
    authState.accessToken = null;
    authState.activeRole = 'coach';
  });

  afterEach(() => {
    authState.accessToken = null;
    authState.activeRole = 'coach';
    vi.clearAllMocks();
  });

  it('fetches /users/me in a single call without activeRole', async () => {
    getMock.mockResolvedValueOnce({ email: 'coach@example.com', roles: ['coach'] });

    const result = await fetchMeProfile('token');

    expect(createApiClientMock).toHaveBeenCalledTimes(1);
    expect(createApiClientMock).toHaveBeenCalledWith({ accessToken: 'token' });
    expect(getMock).toHaveBeenCalledTimes(1);
    expect(getMock).toHaveBeenCalledWith('/users/me');
    expect(result).toEqual({ activeRole: 'coach', email: 'coach@example.com', roles: ['coach'] });
  });

  it('propagates UnauthorizedApiError (401) without retrying', async () => {
    getMock.mockRejectedValueOnce(new UnauthorizedApiError('Unauthorized', 401));

    await expect(fetchMeProfile('token')).rejects.toBeInstanceOf(UnauthorizedApiError);
    expect(getMock).toHaveBeenCalledTimes(1);
  });

  it('uses decoded userId without activeRole or raw JWT in queryKey', () => {
    const jwt = createJwt('user-42');
    authState.accessToken = jwt;
    authState.activeRole = 'coach';

    renderToStaticMarkup(React.createElement(Probe));

    expect(captured.options.queryKey).toEqual(['users', 'me', 'user-42']);
    expect(JSON.stringify(captured.options.queryKey)).not.toContain(jwt);
  });
});
