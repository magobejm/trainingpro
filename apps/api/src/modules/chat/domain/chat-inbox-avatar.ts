import { resolveStoredFileUrl, type StoredFileUrls } from '../../files/domain/resolve-stored-file-url';

export function chatInboxAvatarUrl(input: {
  avatarUrl: null | string;
  clientId: string;
  urls?: StoredFileUrls;
}): null | string {
  const stored = input.avatarUrl?.trim() ?? '';
  if (!stored) return null;
  if (!input.urls) return stored;
  const resolved = resolveStoredFileUrl(stored, input.urls, {
    allowedPrivatePrefixes: [`clients/avatars/${input.clientId}/`],
  });
  return resolved || null;
}
