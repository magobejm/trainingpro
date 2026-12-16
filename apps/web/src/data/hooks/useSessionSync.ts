import { useEffect } from 'react';
import { getAuthPersistenceMode, isSupabaseAuthStorageKey } from '../auth-storage';
import { createSupabaseClient } from '../supabase-client';
import { useAuthStore } from '../../store/auth.store';
import { decodeUserKey } from '../../theme/appearance.logic';

export function useSessionSync(): void {
  const setSession = useAuthStore((state) => state.setSession);
  const hydrateSession = useAuthStore((state) => state.hydrateSession);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const clearSession = useAuthStore((state) => state.clearSession);

  useEffect(() => {
    const supabase = createSupabaseClient();
    void syncInitialSession(supabase, hydrateSession);
    const listener = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        clearSession();
        return;
      }
      const accessToken = session?.access_token;
      if (!accessToken) return;
      const current = useAuthStore.getState();
      if (event === 'INITIAL_SESSION' || !current.sessionHydrated) {
        hydrateSession(accessToken);
        return;
      }
      const incomingUserId = decodeUserKey(accessToken);
      const sameUser = !current.userId || !incomingUserId || current.userId === incomingUserId;
      if (current.accessToken && sameUser) {
        refreshToken(accessToken);
      } else {
        setSession(accessToken);
      }
    });

    const onStorage = (event: StorageEvent) => {
      if (typeof localStorage !== 'undefined' && event.storageArea && event.storageArea !== localStorage) {
        return;
      }
      if (getAuthPersistenceMode() !== 'local') return;
      if (event.key === null || (isSupabaseAuthStorageKey(event.key) && event.newValue === null)) {
        clearSession();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listener.data.subscription.unsubscribe();
      window.removeEventListener('storage', onStorage);
    };
  }, [clearSession, hydrateSession, refreshToken, setSession]);
}

async function syncInitialSession(
  supabase: ReturnType<typeof createSupabaseClient>,
  hydrateSession: (token: null | string) => void,
): Promise<void> {
  try {
    const result = await supabase.auth.getSession();
    hydrateSession(result.data.session?.access_token ?? null);
  } catch {
    hydrateSession(null);
  }
}
