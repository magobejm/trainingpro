import { QueryClient } from '@tanstack/react-query';

/** Datos de la caché que se consideran frescos sin volver a pedirlos. */
export const DEFAULT_STALE_MS = 60_000;

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      mutations: {
        retry: 0,
      },
      queries: {
        refetchOnWindowFocus: false,
        retry: 1,
        staleTime: DEFAULT_STALE_MS,
      },
    },
  });
}
