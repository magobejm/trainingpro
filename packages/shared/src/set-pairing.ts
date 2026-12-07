/**
 * Plans number their sets from 0 and the app logs them from 1 (the number the client sees).
 * Pairing by position keeps both views on the same row.
 */
export type PairedSet<P, L> = {
  logged: L | null;
  /** Number shown to people, starting at 1. */
  number: number;
  planned: P | null;
};

type Indexed = { setIndex: number };

/** The planned set that belongs to the 1-based set number the client logs. */
export function plannedSetForNumber<P extends Indexed>(planned: P[] | null | undefined, setNumber: number): P | null {
  if (!planned?.length) return null;
  return [...planned].sort((a, b) => a.setIndex - b.setIndex)[setNumber - 1] ?? null;
}

export function pairPlannedSets<P extends Indexed, L>(
  planned: P[],
  logs: L[],
  readLogIndex: (log: L) => number | null | undefined,
): Array<PairedSet<P, L>> {
  const sorted = [...planned].sort((a, b) => a.setIndex - b.setIndex);
  const indexed = logs.flatMap((log) => {
    const index = readLogIndex(log);
    return index == null ? [] : [{ index, log }];
  });
  // Older data or fixtures that log from 0 keep their own base.
  const offset = indexed.some((entry) => entry.index === 0) ? 0 : 1;
  const used = new Set<L>();
  const rows: Array<PairedSet<P, L>> = sorted.map((set, position) => {
    const match = indexed.find((entry) => entry.index === position + offset && !used.has(entry.log));
    if (match) used.add(match.log);
    return { logged: match?.log ?? null, number: position + 1, planned: set };
  });
  for (const entry of indexed) {
    if (used.has(entry.log)) continue;
    rows.push({ logged: entry.log, number: entry.index + (1 - offset), planned: null });
  }
  return rows.sort((a, b) => a.number - b.number);
}
