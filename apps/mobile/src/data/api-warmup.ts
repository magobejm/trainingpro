import { resolveApiBaseUrl } from './api-client';

export const WARMUP_COOLDOWN_MS = 60_000;
export const WARMUP_TIMEOUT_MS = 12_000;

let lastWarmupAt: number | null = null;

export type WarmupOptions = {
  baseUrl?: string;
  now?: () => number;
};

/** Fires a silent, cooldown-deduplicated GET /health/ready to wake Cloud Run and Prisma before login completes. */
export async function warmupApi(options?: WarmupOptions): Promise<boolean> {
  const browser = globalThis as { navigator?: { onLine?: boolean } };
  if (browser.navigator?.onLine === false) {
    return false;
  }
  const now = options?.now ? options.now() : Date.now();
  if (lastWarmupAt !== null && now - lastWarmupAt < WARMUP_COOLDOWN_MS) {
    return false;
  }
  lastWarmupAt = now;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WARMUP_TIMEOUT_MS);
  try {
    const response = await fetch(`${resolveApiBaseUrl(options?.baseUrl)}/health/ready`, {
      method: 'GET',
      signal: controller.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function resetApiWarmupForTests(): void {
  lastWarmupAt = null;
}
