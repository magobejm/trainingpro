import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

const REFRESH_KEYS = [
  ['clients', 'me', 'routine'],
  ['clients', 'me', 'plan-days'],
  ['clients', 'me', 'calendar'],
] as const;

/** Al volver a la app solo se vuelven a pedir los datos activos que ya han caducado (rutina, días y calendario). */
export function useRefreshOnForeground(): void {
  const queryClient = useQueryClient();
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      for (const queryKey of REFRESH_KEYS) {
        void queryClient.refetchQueries({ queryKey, stale: true, type: 'active' }).catch(() => undefined);
      }
    });
    return () => subscription.remove();
  }, [queryClient]);
}
