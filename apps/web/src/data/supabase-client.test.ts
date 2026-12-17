import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const createClientMock = vi.fn((url: string, key: string, options?: unknown) => ({ auth: {}, key, options, url }));

vi.mock('@supabase/supabase-js', () => ({
  createClient: createClientMock,
}));

const { webAuthStorage } = await import('./auth-storage');
const { createSupabaseClient, resetSupabaseClientForTests } = await import('./supabase-client');

beforeEach(() => {
  resetSupabaseClientForTests();
  createClientMock.mockClear();
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key-1';
});

afterEach(() => {
  resetSupabaseClientForTests();
  delete process.env.EXPO_PUBLIC_SUPABASE_URL;
  delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
});

describe('createSupabaseClient', () => {
  it('returns the same singleton instance for repeated calls with the same URL and key', () => {
    const first = createSupabaseClient();
    const second = createSupabaseClient();

    expect(first).toBe(second);
    expect(createClientMock).toHaveBeenCalledTimes(1);
  });

  it('creates a distinct instance when URL or anon key changes and resets cleanly', () => {
    const first = createSupabaseClient();
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key-2';
    const second = createSupabaseClient();

    expect(second).not.toBe(first);
    expect(createClientMock).toHaveBeenCalledTimes(2);

    resetSupabaseClientForTests();
    const third = createSupabaseClient();
    expect(third).not.toBe(second);
    expect(createClientMock).toHaveBeenCalledTimes(3);
  });

  it('throws when required Supabase public env vars are missing', () => {
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    expect(() => createSupabaseClient()).toThrow('Missing Supabase public env vars');
  });

  it('wires webAuthStorage into Supabase auth client options', () => {
    createSupabaseClient();
    expect(createClientMock).toHaveBeenCalledWith(
      'https://example.supabase.co',
      'anon-key-1',
      expect.objectContaining({
        auth: expect.objectContaining({
          persistSession: true,
          storage: webAuthStorage,
        }),
      }),
    );
  });
});
