import {
  CoachDisplayNameResolver,
  extractCoachNameFromMetadata,
  resolveCoachFallbackName,
} from '../../src/modules/chat/infra/supabase/coach-display-name.resolver';

describe('CoachDisplayNameResolver', () => {
  const originalEnv = process.env;
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
      SUPABASE_URL: 'https://example.supabase.co/',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('extracts coach display name from supported metadata fields in priority order', () => {
    expect(extractCoachNameFromMetadata({ firstName: 'Laura', lastName: 'Pérez' })).toBe('Laura Pérez');
    expect(extractCoachNameFromMetadata({ first_name: 'Carlos', last_name: 'Gómez' })).toBe('Carlos Gómez');
    expect(extractCoachNameFromMetadata({ full_name: 'Marta Ruiz' })).toBe('Marta Ruiz');
    expect(extractCoachNameFromMetadata({ fullName: 'Sofía Díaz' })).toBe('Sofía Díaz');
    expect(extractCoachNameFromMetadata({ name: 'Elena Gil' })).toBe('Elena Gil');
    expect(extractCoachNameFromMetadata({ displayName: 'Coach Pro' })).toBe('Coach Pro');
    expect(extractCoachNameFromMetadata({ firstName: '   ', name: '' })).toBeNull();
    expect(extractCoachNameFromMetadata(undefined)).toBeNull();
    expect(resolveCoachFallbackName(' coach@example.com ')).toBe('coach@example.com');
    expect(resolveCoachFallbackName('   ')).toBeNull();
  });

  it('resolves coach name from Supabase admin metadata and caches it', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      json: async () => ({ user_metadata: { firstName: 'Laura', lastName: 'Pérez' } }),
      ok: true,
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const resolver = new CoachDisplayNameResolver();
    const first = await resolver.resolve({ email: 'laura@example.com', supabaseUid: 'uid-1' });
    const second = await resolver.resolve({ email: 'laura@example.com', supabaseUid: 'uid-1' });

    expect(first).toBe('Laura Pérez');
    expect(second).toBe('Laura Pérez');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://example.supabase.co/auth/v1/admin/users/uid-1',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('falls back to email when metadata is empty, HTTP fails, or env vars are missing', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({ json: async () => ({ user_metadata: {} }), ok: true })
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockRejectedValueOnce(new Error('network error'));
    global.fetch = fetchMock as unknown as typeof fetch;

    const resolver = new CoachDisplayNameResolver();
    await expect(resolver.resolve({ email: 'empty@example.com', supabaseUid: 'uid-empty' })).resolves.toBe(
      'empty@example.com',
    );
    await expect(resolver.resolve({ email: 'http@example.com', supabaseUid: 'uid-http' })).resolves.toBe('http@example.com');
    await expect(resolver.resolve({ email: 'err@example.com', supabaseUid: 'uid-err' })).resolves.toBe('err@example.com');

    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    await expect(resolver.resolve({ email: 'noenv@example.com', supabaseUid: 'uid-noenv' })).resolves.toBe(
      'noenv@example.com',
    );
  });
});
