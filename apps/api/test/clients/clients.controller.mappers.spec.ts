import {
  mapClientOutput,
  mapProgressPhotoOutput,
} from '../../src/modules/clients/presentation/controllers/clients.controller.mappers';
import type { StoredFileUrls } from '../../src/modules/files/domain/resolve-stored-file-url';
import { clientFixture } from '../contracts/fixtures';

const urls: StoredFileUrls = {
  getPublicUrl: (path) => `https://public.example/${path}`,
  signPrivateUrl: (path) => `https://signed.example/${path}`,
};

describe('clients.controller.mappers media prefix isolation', () => {
  it('signs progress photo only when path matches client progress prefix', () => {
    const basePhoto = {
      archived: false,
      clientId: 'client-1',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      id: 'photo-1',
      imageUrl: 'clients/progress/client-1/front.jpg',
      pose: 'front' as const,
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      uploadedBy: 'client' as const,
    };

    expect(mapProgressPhotoOutput(basePhoto, urls).imageUrl).toBe(
      'https://signed.example/clients/progress/client-1/front.jpg',
    );
    expect(mapProgressPhotoOutput({ ...basePhoto, imageUrl: 'clients/progress/client-2/front.jpg' }, urls).imageUrl).toBe(
      '',
    );
    expect(mapProgressPhotoOutput({ ...basePhoto, imageUrl: 'clients/avatars/client-1/avatar.jpg' }, urls).imageUrl).toBe(
      '',
    );
  });

  it('signs client avatar only for matching client avatar prefix and falls back to default otherwise', () => {
    const baseClient = { ...clientFixture(), id: 'client-1' };

    expect(mapClientOutput({ ...baseClient, avatarUrl: 'clients/avatars/client-1/me.jpg' }, urls).avatarUrl).toBe(
      'https://signed.example/clients/avatars/client-1/me.jpg',
    );

    const crossTenant = mapClientOutput({ ...baseClient, avatarUrl: 'clients/avatars/client-2/me.jpg' }, urls);
    expect(crossTenant.avatarUrl).toMatch(/\/assets\/avatars\/pixar-robot-neutral\.svg$/);

    const wrongKind = mapClientOutput({ ...baseClient, avatarUrl: 'clients/progress/client-1/p.jpg' }, urls);
    expect(wrongKind.avatarUrl).toMatch(/\/assets\/avatars\/pixar-robot-neutral\.svg$/);
  });
});
