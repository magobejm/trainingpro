declare global {
  namespace NodeJS {
    interface ProcessEnv {
      EXPO_PUBLIC_API_BASE_URL?: string;
      EXPO_PUBLIC_SUPABASE_URL?: string;
      EXPO_PUBLIC_SUPABASE_ANON_KEY?: string;
      EXPO_PUBLIC_TURNSTILE_SITE_KEY?: string;
    }
  }

  const process: {
    env: NodeJS.ProcessEnv;
  };
}

export {};
