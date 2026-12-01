import { ApiClientError, createApiClient } from '../api-client';
import type { Auth } from './use-api-auth';

export async function writeItem<TInput>(auth: Auth | null, resource: string, method: 'PATCH' | 'POST', input: TInput) {
  if (!auth) {
    throw new Error('Missing authenticated context');
  }
  const client = createApiClient(auth);
  if (method === 'POST') {
    await client.post(`/library/${resource}`, input);
    return;
  }
  throw new Error('PATCH endpoint requires explicit item id');
}

export async function deleteItem(auth: Auth | null, resource: string, itemId: string): Promise<void> {
  if (!auth) {
    throw new Error('Missing authenticated context');
  }
  await createApiClient(auth).delete(`/library/${resource}/${itemId}`);
}

export async function updateItem<TPayload>(
  auth: Auth | null,
  resource: string,
  itemId: string,
  payload: TPayload,
): Promise<void> {
  if (!auth) {
    throw new Error('Missing authenticated context');
  }
  await createApiClient(auth).patch(`/library/${resource}/${itemId}`, payload);
}

export async function uploadLibraryImage(auth: Auth | null, file: File): Promise<{ imageUrl: string }> {
  if (!auth) {
    throw new Error('Missing authenticated context');
  }
  const form = new FormData();
  form.append('file', file);
  try {
    return await createApiClient(auth).post<{ imageUrl: string }>('/library/media-image', form);
  } catch (error) {
    throw new Error(mapLibraryUploadError(error));
  }
}

function mapLibraryUploadError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.status === 400) {
      const payload = error.responseText.toLowerCase();
      if (payload.includes('size limit')) {
        return 'coach.library.media.errors.imageTooLarge';
      }
      if (payload.includes('image format')) {
        return 'coach.library.media.errors.invalidImageType';
      }
    }
    if (error.status === 401) {
      return 'auth.login.error';
    }
  }
  return 'coach.library.media.errors.uploadFailed';
}
