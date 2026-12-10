import { useQuery } from '@tanstack/react-query';
import { createApiClient } from '../api-client';
import { useAuth } from './use-api-auth';
import type { UnifiedExerciseItem } from './useUnifiedLibraryQuery';

const BATCH_DELAY_MS = 15;
const MAX_IDS_PER_REQUEST = 40;

type Waiter = { reject: (error: unknown) => void; resolve: (item: UnifiedExerciseItem | null) => void };
type FetchByIds = (ids: string[]) => Promise<UnifiedExerciseItem[]>;

/** Groups the lookups made in the same moment into a single request per chunk of ids. */
export function createExerciseBatcher() {
  let queue = new Map<string, Waiter[]>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let fetchByIds: FetchByIds | null = null;

  const flush = async () => {
    const batch = queue;
    const fetcher = fetchByIds;
    queue = new Map();
    timer = null;
    if (!fetcher) return;
    const ids = [...batch.keys()];
    const chunks: string[][] = [];
    for (let i = 0; i < ids.length; i += MAX_IDS_PER_REQUEST) chunks.push(ids.slice(i, i + MAX_IDS_PER_REQUEST));
    await Promise.all(
      chunks.map(async (chunk) => {
        try {
          const byId = new Map((await fetcher(chunk)).map((item) => [item.id, item]));
          for (const id of chunk) for (const waiter of batch.get(id) ?? []) waiter.resolve(byId.get(id) ?? null);
        } catch (error) {
          for (const id of chunk) for (const waiter of batch.get(id) ?? []) waiter.reject(error);
        }
      }),
    );
  };

  return (id: string, fetcher: FetchByIds): Promise<UnifiedExerciseItem | null> =>
    new Promise((resolve, reject) => {
      fetchByIds = fetcher;
      queue.set(id, [...(queue.get(id) ?? []), { reject, resolve }]);
      timer ??= setTimeout(() => void flush(), BATCH_DELAY_MS);
    });
}

const loadThumbnail = createExerciseBatcher();

/** Library item of one exercise, fetched together with the other thumbnails shown on the same screen. */
export function useExerciseThumbnail(libraryId: string | null | undefined) {
  const auth = useAuth();
  const id = libraryId?.trim() ?? '';
  return useQuery({
    enabled: Boolean(auth) && id.length > 0,
    queryFn: () =>
      loadThumbnail(id, async (ids) => {
        const params = new URLSearchParams({ ids: ids.join(',') });
        const res = await createApiClient(auth!).get<{ items: UnifiedExerciseItem[] }>(
          `/library/exercises/all?${params.toString()}`,
        );
        return res.items;
      }),
    queryKey: ['library', 'exercises', 'thumbnail', id, auth?.userId],
    staleTime: 5 * 60 * 1000,
  });
}

/** Media of a set of exercises (id -> mediaUrl) without downloading the whole library. */
export function useExerciseMediaMap(libraryIds: string[]) {
  const auth = useAuth();
  const ids = [...new Set(libraryIds.filter(Boolean))].sort();
  return useQuery({
    enabled: Boolean(auth) && ids.length > 0,
    queryFn: async () => {
      const chunks: string[][] = [];
      for (let i = 0; i < ids.length; i += MAX_IDS_PER_REQUEST) chunks.push(ids.slice(i, i + MAX_IDS_PER_REQUEST));
      const pages = await Promise.all(
        chunks.map((chunk) =>
          createApiClient(auth!).get<{ items: UnifiedExerciseItem[] }>(
            `/library/exercises/all?${new URLSearchParams({ ids: chunk.join(',') }).toString()}`,
          ),
        ),
      );
      const map: Record<string, string | null> = {};
      for (const page of pages) for (const item of page.items) map[item.id] = item.mediaUrl ?? null;
      return map;
    },
    queryKey: ['library', 'exercises', 'media-map', ids.join(','), auth?.userId],
    staleTime: 5 * 60 * 1000,
  });
}
