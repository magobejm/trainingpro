import {
  extractStorageObjectPath,
  resolveStoredFileUrl,
  type StoredFileUrls,
} from '../../src/modules/files/domain/resolve-stored-file-url';

const SUPABASE_URL = 'http://127.0.0.1:54321';

const urls: StoredFileUrls = {
  getPublicUrl: (path) => `https://prod.supabase.co/storage/v1/object/public/trainerpro-prod/${path}`,
  signPrivateUrl: (path) => `https://api.example/files/private/${path}?exp=1&sig=abc`,
};

describe('extractStorageObjectPath', () => {
  const originalSupabaseUrl = process.env.SUPABASE_URL;

  beforeEach(() => {
    delete process.env.SUPABASE_URL;
  });

  afterAll(() => {
    if (originalSupabaseUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = originalSupabaseUrl;
  });

  it('returns bare storage paths unchanged', () => {
    expect(extractStorageObjectPath('clients/avatars/client-1/photo.jpg')).toBe('clients/avatars/client-1/photo.jpg');
  });

  it('extracts object path only when SUPABASE_URL origin matches', () => {
    const devUrl = `${SUPABASE_URL}/storage/v1/object/public/trainerpro-dev/clients/avatars/client-1/photo.jpg`;
    expect(extractStorageObjectPath(devUrl)).toBeNull();
    expect(extractStorageObjectPath(devUrl, SUPABASE_URL)).toBe('clients/avatars/client-1/photo.jpg');
    expect(
      extractStorageObjectPath(
        'https://evil.supabase.co/storage/v1/object/public/trainerpro-dev/clients/avatars/client-1/photo.jpg',
        SUPABASE_URL,
      ),
    ).toBeNull();
  });

  it('returns null for non-storage HTTP URLs', () => {
    expect(extractStorageObjectPath('https://api.example.com/assets/avatars/pixar-1.png', SUPABASE_URL)).toBeNull();
  });
});

describe('resolveStoredFileUrl', () => {
  it('signs private paths and matching-origin Supabase URLs when prefix is allowed', () => {
    expect(
      resolveStoredFileUrl('clients/progress/client-1/photo.jpg', urls, {
        allowedPrivatePrefixes: ['clients/progress/client-1/'],
      }),
    ).toBe('https://api.example/files/private/clients/progress/client-1/photo.jpg?exp=1&sig=abc');

    expect(
      resolveStoredFileUrl(
        `${SUPABASE_URL}/storage/v1/object/public/trainerpro-dev/clients/avatars/client-1/photo.jpg`,
        urls,
        {
          allowedPrivatePrefixes: ['clients/avatars/client-1/'],
          supabaseUrl: SUPABASE_URL,
        },
      ),
    ).toBe('https://api.example/files/private/clients/avatars/client-1/photo.jpg?exp=1&sig=abc');
  });

  it('refuses to sign private paths outside allowedPrivatePrefixes or foreign-origin storage URLs', () => {
    expect(
      resolveStoredFileUrl('clients/progress/client-2/photo.jpg', urls, {
        allowedPrivatePrefixes: ['clients/progress/client-1/'],
      }),
    ).toBe('');

    expect(
      resolveStoredFileUrl(
        `${SUPABASE_URL}/storage/v1/object/public/trainerpro-dev/clients/avatars/client-2/photo.jpg`,
        urls,
        {
          allowedPrivatePrefixes: ['clients/avatars/client-1/'],
          supabaseUrl: SUPABASE_URL,
        },
      ),
    ).toBe('');

    const foreignUrl = 'https://evil.supabase.co/storage/v1/object/public/bucket/clients/avatars/client-2/photo.jpg';
    expect(
      resolveStoredFileUrl(foreignUrl, urls, {
        allowedPrivatePrefixes: ['clients/avatars/client-1/'],
        supabaseUrl: SUPABASE_URL,
      }),
    ).toBe(foreignUrl);
  });

  it('keeps library uploads on the public bucket', () => {
    expect(resolveStoredFileUrl('library/images/coach-1/photo.jpg', urls)).toBe(
      'https://prod.supabase.co/storage/v1/object/public/trainerpro-prod/library/images/coach-1/photo.jpg',
    );
  });

  it('keeps external asset URLs unchanged', () => {
    const url = 'https://api.example.com/assets/avatars/pixar-1.png';
    expect(resolveStoredFileUrl(url, urls)).toBe(url);
  });
});
