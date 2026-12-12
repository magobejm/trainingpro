export type FrontEnv = {
  EXPO_PUBLIC_API_BASE_URL?: string;
  EXPO_PUBLIC_SUPABASE_ANON_KEY?: string;
  EXPO_PUBLIC_SUPABASE_URL?: string;
  EXPO_PUBLIC_TURNSTILE_SITE_KEY?: string;
};

export function readFrontEnv(): FrontEnv {
  return {
    ...readViteEnv(),
    ...readProcessEnv(),
  };
}

function readViteEnv(): FrontEnv {
  const metaEnv = (import.meta as ImportMeta & { env?: FrontEnv }).env ?? {};
  return {
    EXPO_PUBLIC_API_BASE_URL: metaEnv.EXPO_PUBLIC_API_BASE_URL,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: metaEnv.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    EXPO_PUBLIC_SUPABASE_URL: metaEnv.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_TURNSTILE_SITE_KEY: metaEnv.EXPO_PUBLIC_TURNSTILE_SITE_KEY,
  };
}

function readProcessEnv(): FrontEnv {
  const scope = globalThis as { process?: { env?: FrontEnv } };
  return scope.process?.env ?? {};
}
