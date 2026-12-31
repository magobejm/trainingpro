import { Injectable } from '@nestjs/common';

const SUCCESS_TTL_MS = 5 * 60_000;
const ERROR_TTL_MS = 30_000;
const MAX_CACHE_ENTRIES = 500;
const FETCH_TIMEOUT_MS = 2_500;

type CacheEntry = {
  expiresAt: number;
  name: string | null;
};

type SupabaseAdminUserResponse = {
  user?: { user_metadata?: Record<string, unknown> };
  user_metadata?: Record<string, unknown>;
};

function trimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function joinNameParts(first: unknown, last: unknown): string | null {
  const joined = [trimmedString(first), trimmedString(last)].filter(Boolean).join(' ');
  return joined.length > 0 ? joined : null;
}

export function extractCoachNameFromMetadata(metadata?: Record<string, unknown>): string | null {
  if (!metadata) return null;
  const camelParts = joinNameParts(metadata.firstName, metadata.lastName);
  if (camelParts) return camelParts;
  const snakeParts = joinNameParts(metadata.first_name, metadata.last_name);
  if (snakeParts) return snakeParts;
  for (const key of ['full_name', 'fullName', 'name', 'displayName'] as const) {
    const candidate = trimmedString(metadata[key]);
    if (candidate) return candidate;
  }
  return null;
}

export function resolveCoachFallbackName(email?: null | string): string | null {
  const value = email?.trim() ?? '';
  return value.length > 0 ? value : null;
}

@Injectable()
export class CoachDisplayNameResolver {
  private readonly cache = new Map<string, CacheEntry>();

  async resolve(input: { email?: null | string; supabaseUid?: null | string }): Promise<string | null> {
    const fallback = resolveCoachFallbackName(input.email);
    const supabaseUid = input.supabaseUid?.trim() ?? '';
    const baseUrl = process.env.SUPABASE_URL?.trim() ?? '';
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';
    if (!supabaseUid || !baseUrl || !serviceKey) return fallback;

    const now = Date.now();
    const cached = this.cache.get(supabaseUid);
    if (cached && cached.expiresAt > now) {
      return cached.name ?? fallback;
    }

    const name = await this.fetchMetadataName(baseUrl, serviceKey, supabaseUid);
    const ttl = name === undefined ? ERROR_TTL_MS : SUCCESS_TTL_MS;
    const cachedName = name ?? null;
    this.store(supabaseUid, { expiresAt: now + ttl, name: cachedName });
    return cachedName ?? fallback;
  }

  private async fetchMetadataName(
    baseUrl: string,
    serviceKey: string,
    supabaseUid: string,
  ): Promise<string | null | undefined> {
    try {
      const url = `${baseUrl.replace(/\/+$/, '')}/auth/v1/admin/users/${encodeURIComponent(supabaseUid)}`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
        },
        method: 'GET',
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!response.ok) return undefined;
      const payload = (await response.json()) as SupabaseAdminUserResponse;
      return extractCoachNameFromMetadata(payload.user_metadata ?? payload.user?.user_metadata);
    } catch {
      return undefined;
    }
  }

  private store(key: string, entry: CacheEntry): void {
    if (this.cache.size >= MAX_CACHE_ENTRIES && !this.cache.has(key)) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) this.cache.delete(oldestKey);
    }
    this.cache.set(key, entry);
  }
}
