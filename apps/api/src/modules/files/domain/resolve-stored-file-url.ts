import type { FileStoragePort } from './file-storage.port';
import { isPrivateStoragePath, normalizeStoragePath } from './private-storage-path';

const SUPABASE_PUBLIC_OBJECT_PATH = /\/storage\/v1\/object\/public\/[^/]+\/(.+)$/;

export type StoredFileUrls = {
  getPublicUrl(path: string): string;
  signPrivateUrl(path: string): string;
};

export type ResolveStoredFileUrlOptions = {
  allowedPrivatePrefixes?: string[];
  supabaseUrl?: string;
};

/** Extracts the object path from a configured Supabase public URL, or returns bare storage paths unchanged. */
export function extractStorageObjectPath(storedValue: string, supabaseUrl?: string): string | null {
  const trimmed = storedValue.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (!trimmed.toLowerCase().startsWith('http')) {
    return trimmed;
  }
  const configuredOrigin = readOrigin(supabaseUrl ?? process.env.SUPABASE_URL);
  if (!configuredOrigin) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.origin !== configuredOrigin) {
      return null;
    }
    const match = parsed.pathname.match(SUPABASE_PUBLIC_OBJECT_PATH);
    return match?.[1] ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

/** Resolves a stored path or legacy Supabase URL. Private prefixes become signed URLs. */
export function resolveStoredFileUrl(
  storedValue: string,
  urls?: StoredFileUrls,
  options?: ResolveStoredFileUrlOptions,
): string {
  if (!urls) {
    return storedValue;
  }
  const objectPath = extractStorageObjectPath(storedValue, options?.supabaseUrl);
  if (!objectPath) {
    return storedValue;
  }
  let normalized: string;
  try {
    normalized = normalizeStoragePath(objectPath);
  } catch {
    return storedValue;
  }
  if (isPrivateStoragePath(normalized)) {
    if (options?.allowedPrivatePrefixes && !options.allowedPrivatePrefixes.some((prefix) => normalized.startsWith(prefix))) {
      return '';
    }
    return urls.signPrivateUrl(normalized);
  }
  return urls.getPublicUrl(normalized);
}

function readOrigin(rawUrl: string | undefined): string | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const origin = new URL(trimmed).origin;
    return origin === 'null' ? null : origin;
  } catch {
    return null;
  }
}

export function toStoredFileUrls(storage: FileStoragePort, signer: { sign(path: string): string }): StoredFileUrls {
  return {
    getPublicUrl: (path) => storage.getPublicUrl(path),
    signPrivateUrl: (path) => signer.sign(path),
  };
}
