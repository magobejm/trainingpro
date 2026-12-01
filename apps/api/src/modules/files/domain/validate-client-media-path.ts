import { BadRequestException } from '@nestjs/common';
import { normalizeStoragePath } from './private-storage-path';
import { extractStorageObjectPath } from './resolve-stored-file-url';

export type ValidateClientMediaPathOptions = {
  allowedPrefix: string;
  errorMessage: string;
  supabaseUrl?: string;
};

/**
 * Validates a client media reference on write:
 * - Bare/non-HTTP paths must normalize cleanly and start with `allowedPrefix`.
 * - HTTP(S) `/storage/v1/object/public/` URLs must match the configured `SUPABASE_URL`
 *   origin and normalize to a path starting with `allowedPrefix`.
 * - Safe external non-storage HTTP(S) URLs are allowed unchanged.
 */
export function validateClientMediaPath(value: string, options: ValidateClientMediaPathOptions): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new BadRequestException(options.errorMessage);
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return validateHttpMediaUrl(trimmed, options);
  }
  return validateBareStoragePath(trimmed, options);
}

function validateHttpMediaUrl(urlValue: string, options: ValidateClientMediaPathOptions): string {
  let parsed: URL;
  let decodedPathname: string;
  try {
    parsed = new URL(urlValue);
    decodedPathname = decodeURIComponent(parsed.pathname);
  } catch {
    throw new BadRequestException(options.errorMessage);
  }
  if (isSupabasePublicStoragePath(parsed.pathname) || isSupabasePublicStoragePath(decodedPathname)) {
    const objectPath = extractStorageObjectPath(urlValue, options.supabaseUrl);
    if (!objectPath) {
      throw new BadRequestException(options.errorMessage);
    }
    validateBareStoragePath(objectPath, options);
  }
  return urlValue;
}

function isSupabasePublicStoragePath(pathname: string): boolean {
  return pathname.toLowerCase().includes('/storage/v1/object/public/');
}

function validateBareStoragePath(pathValue: string, options: ValidateClientMediaPathOptions): string {
  let normalized: string;
  try {
    normalized = normalizeStoragePath(pathValue);
  } catch {
    throw new BadRequestException(options.errorMessage);
  }
  if (!normalized.startsWith(options.allowedPrefix)) {
    throw new BadRequestException(options.errorMessage);
  }
  return normalized;
}
