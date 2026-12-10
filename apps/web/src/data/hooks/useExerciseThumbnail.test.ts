import { afterEach, describe, expect, it, vi } from 'vitest';
import { createExerciseBatcher } from './useExerciseThumbnail';
import type { UnifiedExerciseItem } from './useUnifiedLibraryQuery';

const item = (id: string) => ({ id, mediaUrl: `/media/${id}.webp` }) as unknown as UnifiedExerciseItem;

describe('createExerciseBatcher', () => {
  afterEach(() => vi.useRealTimers());

  it('groups lookups made together into a single request', async () => {
    vi.useFakeTimers();
    const load = createExerciseBatcher();
    const fetcher = vi.fn(async (ids: string[]) => ids.map(item));
    const first = load('a', fetcher);
    const second = load('b', fetcher);
    const repeated = load('a', fetcher);
    await vi.advanceTimersByTimeAsync(50);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith(['a', 'b']);
    expect(await first).toMatchObject({ id: 'a' });
    expect(await second).toMatchObject({ id: 'b' });
    expect(await repeated).toMatchObject({ id: 'a' });
  });

  it('resolves null for ids the API did not return and splits big batches', async () => {
    vi.useFakeTimers();
    const load = createExerciseBatcher();
    const fetcher = vi.fn(async (ids: string[]) => ids.filter((id) => id !== 'missing').map(item));
    const ids = Array.from({ length: 45 }, (_, index) => `id-${index}`);
    const results = [...ids, 'missing'].map((id) => load(id, fetcher));
    await vi.advanceTimersByTimeAsync(50);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(await results[results.length - 1]).toBeNull();
    expect(await results[0]).toMatchObject({ id: 'id-0' });
  });

  it('rejects every waiter of a failed request', async () => {
    vi.useFakeTimers();
    const load = createExerciseBatcher();
    const failure = new Error('boom');
    const pending = load('a', async () => {
      throw failure;
    });
    const assertion = expect(pending).rejects.toBe(failure);
    await vi.advanceTimersByTimeAsync(50);
    await assertion;
  });
});
