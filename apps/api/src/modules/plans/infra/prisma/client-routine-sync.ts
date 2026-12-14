/** How many new week copies one HTTP request may create before it answers. */
export const WEEKS_SYNCED_PER_REQUEST = 1;

/**
 * Missing microcycles to copy now. The current one comes first so a request that
 * stops early still leaves the week the coach is looking at.
 */
export function weekIndexesToSync(input: {
  current: number;
  existing: Iterable<number>;
  maxNewWeeks?: number;
  wanted: Iterable<number>;
}): { create: number[]; pendingWeeks: number } {
  const have = new Set(input.existing);
  const pending = [...new Set(input.wanted)].filter((index) => !have.has(index));
  pending.sort((left, right) => Math.abs(left - input.current) - Math.abs(right - input.current) || right - left);
  const create = input.maxNewWeeks == null ? pending : pending.slice(0, Math.max(0, input.maxNewWeeks));
  return { create, pendingWeeks: pending.length - create.length };
}
