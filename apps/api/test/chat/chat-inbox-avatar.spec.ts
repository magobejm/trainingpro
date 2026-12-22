import { chatInboxAvatarUrl } from '../../src/modules/chat/domain/chat-inbox-avatar';

describe('chatInboxAvatarUrl', () => {
  const urls = {
    getPublicUrl: (path: string) => `https://cdn.example/${path}`,
    signPrivateUrl: (path: string) => `https://api.example/files/private/${path}?sig=1`,
  };

  it('returns null when the client has no photo', () => {
    expect(chatInboxAvatarUrl({ avatarUrl: null, clientId: 'client-1', urls })).toBeNull();
    expect(chatInboxAvatarUrl({ avatarUrl: '   ', clientId: 'client-1', urls })).toBeNull();
  });

  it('keeps the same public photo shown in Clients', () => {
    expect(
      chatInboxAvatarUrl({
        avatarUrl: 'http://localhost:8080/assets/avatars/avatar-01.png',
        clientId: 'client-1',
        urls,
      }),
    ).toBe('http://localhost:8080/assets/avatars/avatar-01.png');
  });

  it('signs a private client photo', () => {
    expect(
      chatInboxAvatarUrl({
        avatarUrl: 'clients/avatars/client-1/photo.jpg',
        clientId: 'client-1',
        urls,
      }),
    ).toBe('https://api.example/files/private/clients/avatars/client-1/photo.jpg?sig=1');
  });
});
