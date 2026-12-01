import { UnauthorizedException } from '@nestjs/common';

const mockJwtVerify = jest.fn();
const mockCreateRemoteJWKSet = jest.fn(() => Symbol('jwks'));

jest.mock('jose', () => ({
  createRemoteJWKSet: mockCreateRemoteJWKSet,
  jwtVerify: mockJwtVerify,
}));

import { SupabaseJwtVerifier } from '../../src/modules/auth/infra/supabase/supabase-jwt-verifier';

describe('SupabaseJwtVerifier', () => {
  const originalSupabaseUrl = process.env.SUPABASE_URL;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.SUPABASE_URL = 'https://example.supabase.co';
  });

  afterAll(() => {
    if (originalSupabaseUrl === undefined) {
      delete process.env.SUPABASE_URL;
    } else {
      process.env.SUPABASE_URL = originalSupabaseUrl;
    }
  });

  it('ignores user_metadata.roles completely', async () => {
    mockJwtVerify.mockResolvedValue({
      payload: {
        email: 'client@example.com',
        role: 'authenticated',
        sub: 'user-1',
        user_metadata: { roles: ['coach', 'admin'] },
      },
    });
    const verifier = new SupabaseJwtVerifier();

    const user = await verifier.verify('token-1');

    expect(user).toEqual({
      email: 'client@example.com',
      roles: ['authenticated'],
      subject: 'user-1',
    });
  });

  it('returns app_metadata.roles normalized to lowercase', async () => {
    mockJwtVerify.mockResolvedValue({
      payload: {
        app_metadata: { roles: ['COACH', 'Admin', 'coach'] },
        email: 'coach@example.com',
        sub: 'user-2',
      },
    });
    const verifier = new SupabaseJwtVerifier();

    const user = await verifier.verify('token-2');

    expect(user).toEqual({
      email: 'coach@example.com',
      roles: ['coach', 'admin'],
      subject: 'user-2',
    });
  });

  it('validates issuer without trailing slash and audience authenticated', async () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co///';
    mockJwtVerify.mockResolvedValue({
      payload: {
        app_metadata: { roles: ['coach'] },
        sub: 'user-3',
      },
    });
    const verifier = new SupabaseJwtVerifier();

    await verifier.verify('token-3');

    expect(mockCreateRemoteJWKSet).toHaveBeenCalledWith(
      new URL('https://example.supabase.co/auth/v1/.well-known/jwks.json'),
    );
    expect(mockJwtVerify).toHaveBeenCalledWith('token-3', expect.anything(), {
      audience: 'authenticated',
      issuer: 'https://example.supabase.co/auth/v1',
    });
  });

  it('trims a trailing newline from the supabase url before checking the issuer', async () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co\r\n';
    mockJwtVerify.mockResolvedValue({
      payload: {
        sub: 'user-4',
      },
    });
    const verifier = new SupabaseJwtVerifier();

    await verifier.verify('token-4');

    expect(mockJwtVerify).toHaveBeenCalledWith('token-4', expect.anything(), {
      audience: 'authenticated',
      issuer: 'https://example.supabase.co/auth/v1',
    });
  });

  it('throws UnauthorizedException when token has no sub', async () => {
    mockJwtVerify.mockResolvedValue({
      payload: {
        app_metadata: { roles: ['coach'] },
      },
    });
    const verifier = new SupabaseJwtVerifier();

    await expect(verifier.verify('token-no-sub')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('throws UnauthorizedException when jwtVerify rejects', async () => {
    mockJwtVerify.mockRejectedValue(new Error('invalid signature'));
    const verifier = new SupabaseJwtVerifier();

    await expect(verifier.verify('bad-token')).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
