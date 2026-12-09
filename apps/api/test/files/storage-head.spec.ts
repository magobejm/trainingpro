import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LocalDiskStorageAdapter } from '../../src/modules/files/infra/local/local-disk-storage.adapter';
import { SupabaseStorageAdapter } from '../../src/modules/files/infra/supabase/supabase-storage.adapter';

describe('PrivateFileStoragePort.head adapters', () => {
  const createdDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(createdDirs.splice(0).map((dir) => rm(dir, { force: true, recursive: true })));
  });

  it('LocalDiskStorageAdapter.head reads byte size via stat without downloading and returns null for missing files', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'trainerpro-storage-head-'));
    createdDirs.push(dir);
    const adapter = new LocalDiskStorageAdapter(dir, false);
    const path = 'chat/11111111-1111-4111-8111-111111111111/clip.png';

    await adapter.upload({ contentType: 'image/png', data: Buffer.from('hello-png'), path });

    await expect(adapter.head(path)).resolves.toEqual({ contentType: 'image/png', sizeBytes: 9 });
    await expect(adapter.head('chat/11111111-1111-4111-8111-111111111111/missing.png')).resolves.toBeNull();
  });

  it('SupabaseStorageAdapter.head uses storage.info without calling download', async () => {
    const info = jest.fn();
    const download = jest.fn();
    const client = { storage: { from: jest.fn(() => ({ download, info })) } };
    const adapter = new SupabaseStorageAdapter('private-bucket', client as never, false);
    const path = 'chat/11111111-1111-4111-8111-111111111111/doc.pdf';

    info.mockResolvedValueOnce({ data: { contentType: 'application/pdf', size: 2048 }, error: null });
    await expect(adapter.head(path)).resolves.toEqual({ contentType: 'application/pdf', sizeBytes: 2048 });
    expect(download).not.toHaveBeenCalled();

    info.mockResolvedValueOnce({ data: null, error: { message: 'Object not found', statusCode: '404' } });
    await expect(adapter.head(path)).resolves.toBeNull();
  });
});
