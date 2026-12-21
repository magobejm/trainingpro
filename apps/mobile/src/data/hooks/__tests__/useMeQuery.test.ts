import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createApiClient, UnauthorizedApiError } from '../../api-client';
import { fetchMeProfile, useMeQuery } from '../useMeQuery';

let capturedOptions: Record<string, unknown> = {};
const mockGet = jest.fn();
const mockAuthState = {
  accessToken: 'jwt-token' as string | null,
  activeRole: 'client' as 'admin' | 'coach' | 'client' | null,
  setAvailableRoles: jest.fn(),
  userId: 'user-42' as string | null,
};

jest.mock('@tanstack/react-query', () => ({
  useQuery: (options: Record<string, unknown>) => {
    capturedOptions = options;
    return { data: undefined, error: null };
  },
}));
jest.mock('../../../store/auth.store', () => ({
  useAuthStore: (selector: (state: typeof mockAuthState) => unknown) => selector(mockAuthState),
}));
jest.mock('../../api-client', () => {
  const actual = jest.requireActual<typeof import('../../api-client')>('../../api-client');
  return {
    ...actual,
    createApiClient: jest.fn(() => ({ get: mockGet })),
  };
});
jest.mock('../../auth-service', () => ({ handleUnauthorized: jest.fn() }));
jest.mock('../../startup-metrics', () => ({ markStartupStep: jest.fn() }));

function Probe(): null {
  useMeQuery();
  return null;
}

beforeEach(() => {
  capturedOptions = {};
  mockGet.mockReset();
  (createApiClient as jest.Mock).mockClear();
  mockAuthState.accessToken = 'jwt-token';
  mockAuthState.activeRole = 'client';
  mockAuthState.userId = 'user-42';
});

describe('mobile useMeQuery (#219)', () => {
  it('uses queryKey without activeRole so resolving the role does not refetch', () => {
    mockAuthState.activeRole = null;
    renderToStaticMarkup(React.createElement(Probe));
    expect(capturedOptions.queryKey).toEqual(['users', 'me', 'user-42']);

    mockAuthState.activeRole = 'client';
    renderToStaticMarkup(React.createElement(Probe));
    expect(capturedOptions.queryKey).toEqual(['users', 'me', 'user-42']);
  });

  it('fetches /users/me in a single call without X-Active-Role', async () => {
    mockGet.mockResolvedValueOnce({ email: 'client@example.com', roles: ['client'] });

    const result = await fetchMeProfile('jwt-token');

    expect(createApiClient).toHaveBeenCalledTimes(1);
    expect(createApiClient).toHaveBeenCalledWith({ accessToken: 'jwt-token', skipUnauthorizedHandler: true });
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith('/users/me');
    expect(result).toEqual({ activeRole: 'client', email: 'client@example.com', roles: ['client'] });
  });

  it('propagates UnauthorizedApiError without retrying', async () => {
    mockGet.mockRejectedValueOnce(new UnauthorizedApiError('Unauthorized', 401));

    await expect(fetchMeProfile('jwt-token')).rejects.toBeInstanceOf(UnauthorizedApiError);
    expect(mockGet).toHaveBeenCalledTimes(1);
  });
});
