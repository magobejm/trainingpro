import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { webAuthStorage } from './auth-storage';
import { readFrontEnv } from './env';

const clients = new Map<string, SupabaseClient>();

export function createSupabaseClient(): SupabaseClient {
  const env = readFrontEnv();
  const supabaseUrl = env.EXPO_PUBLIC_SUPABASE_URL;
  const anonKey = env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    throw new Error(`Missing Supabase public env vars: url=${Boolean(supabaseUrl)} key=${Boolean(anonKey)}`);
  }
  const cacheKey = `${supabaseUrl}::${anonKey}`;
  const existing = clients.get(cacheKey);
  if (existing) {
    return existing;
  }
  const client = createClient(supabaseUrl, anonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      storage: webAuthStorage,
    },
  });
  clients.set(cacheKey, client);
  return client;
}

export function resetSupabaseClientForTests(): void {
  clients.clear();
}
