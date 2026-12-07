import type { Prisma } from '@prisma/client';
import { pairPlannedSets, type RoutineEditorBlockKind, type RoutineEditorLogged } from '@trainerpro/shared';

/** Session blocks of every kind but strength, with the sets the client logged. */
export const BLOCK_LOG_INCLUDE = {
  cardioBlocks: { include: { intervalLogs: true }, where: { archivedAt: null } },
  isometricBlocks: { include: { logs: true }, where: { archivedAt: null } },
  mobilityBlocks: { include: { logs: true }, where: { archivedAt: null } },
  plioBlocks: { include: { logs: true }, where: { archivedAt: null } },
  sportBlocks: { include: { setLogs: true }, where: { archivedAt: null } },
} as const;

type Row = Record<string, unknown>;
type Decimal = Prisma.Decimal | number | null | undefined;

export type LoggedBlock = {
  displayName: string;
  kind: RoutineEditorBlockKind;
  logs: Row[];
  sourceId: string | null;
};

type SessionWithBlocks = {
  cardioBlocks?: Row[];
  isometricBlocks?: Row[];
  mobilityBlocks?: Row[];
  plioBlocks?: Row[];
  sportBlocks?: Row[];
};

const SOURCES: Array<[RoutineEditorBlockKind, keyof SessionWithBlocks, string, string]> = [
  ['cardio', 'cardioBlocks', 'intervalLogs', 'sourceCardioMethodId'],
  ['plio', 'plioBlocks', 'logs', 'sourcePlioExerciseId'],
  ['mobility', 'mobilityBlocks', 'logs', 'sourceMobilityExerciseId'],
  ['sport', 'sportBlocks', 'setLogs', 'sourceSportId'],
  ['isometric', 'isometricBlocks', 'logs', 'sourceIsometricExerciseId'],
];

/** Plan block field that holds the library id each kind was prescribed from. */
const LIBRARY_ID: Record<RoutineEditorBlockKind, string> = {
  cardio: 'cardioMethodLibraryId',
  isometric: 'isometricExerciseLibraryId',
  mobility: 'mobilityExerciseLibraryId',
  plio: 'plioExerciseLibraryId',
  sport: 'sportLibraryId',
};

const num = (value: Decimal) => (value == null ? null : Number(value));
const read = (value: unknown): number | null => (value == null ? null : Number(value));

export function loggedBlocks(session: SessionWithBlocks): LoggedBlock[] {
  return SOURCES.flatMap(([kind, key, logsKey, sourceKey]) =>
    (session[key] ?? []).map((block) => ({
      displayName: String(block.displayName ?? ''),
      kind,
      logs: (block[logsKey] as Row[] | undefined) ?? [],
      sourceId: (block[sourceKey] as string | null | undefined) ?? null,
    })),
  );
}

/** Pairs each prescribed block with the one the client logged, so repeated exercises line up. */
export function matchBlockLogs<B extends Row & { displayName: string }>(
  kind: RoutineEditorBlockKind,
  blocks: B[],
  logged: LoggedBlock[],
): Array<LoggedBlock | null> {
  const candidates = logged.filter((block) => block.kind === kind);
  const taken = new Set<LoggedBlock>();
  return blocks.map((block) => {
    const libraryId = block[LIBRARY_ID[kind]] as string | null | undefined;
    const found = candidates.find(
      (candidate) =>
        !taken.has(candidate) &&
        (libraryId ? candidate.sourceId === libraryId : candidate.displayName === block.displayName),
    );
    if (found) taken.add(found);
    return found ?? null;
  });
}

function toLogged(row: Row): RoutineEditorLogged {
  const heartRate = read(row.heartRateDone ?? row.avgHeartRate);
  return {
    distanceMeters: read(row.distanceDoneMeters),
    durationSeconds: read(row.durationSecondsDone),
    fcMaxPct: read(row.hrMaxPctDone),
    fcMaxPctMax: read(row.hrMaxPctDoneMax),
    fcReservePct: read(row.hrReservePctDone),
    fcReservePctMax: read(row.hrReservePctDoneMax),
    heartRate,
    heartRateMax: read(row.heartRateDoneMax ?? row.avgHeartRateMax),
    reps: read(row.repsDone),
    restSeconds: read(row.restSecondsDone),
    rir: read(row.effortRir),
    rom: typeof row.romDone === 'string' ? row.romDone : null,
    rpe: num(row.effortRpe as Decimal),
    weightKg: num(row.weightDoneKg as Decimal),
  };
}

/** What the client did for each prescribed set of a block, in the same order. */
export function blockLoggedBySet(
  sets: Array<{ setIndex: number }>,
  block: LoggedBlock | null,
): Array<RoutineEditorLogged | null> {
  if (!block) return sets.map(() => null);
  const pairs = pairPlannedSets(sets, block.logs, (log) => read(log.setIndex ?? log.intervalIndex));
  return sets.map((set) => {
    const log = pairs.find((pair) => pair.planned === set)?.logged;
    return log ? toLogged(log) : null;
  });
}
