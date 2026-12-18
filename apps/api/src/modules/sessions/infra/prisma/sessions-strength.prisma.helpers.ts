import { Prisma } from '@prisma/client';
import { readSessionOrigins } from '../../../../common/plan/session-origins.prisma';
import { CLIENT_WARMUPS_INCLUDE, mapClientWarmups } from '../../../../common/plan/client-warmups.mapper';
import type { ClientRoutineWarmup } from '@trainerpro/shared';
import {
  buildPlanDayGroupLookup,
  type ExerciseGroupFields,
  PLAN_EXERCISE_GROUP_INCLUDE,
} from '../../../../common/plan/plan-exercise-group.mapper';
import { buildPlanDayPlannedSetsLookup } from '../../../../common/plan/plan-day-planned-sets.mapper';
import { buildPlanDayLockedFieldsLookup } from '../../../../common/plan/read-locked-fields';
import { toRpeNumber } from '../../../../common/plan/rpe-number';
import type { PlannedSetSnapshot } from '../../../../common/notes/planned-set.mapper';
import { readPlannedSetsJson } from '../../../../common/notes/session-note-snapshot';
import { stampCompletionOrder } from '../../domain/exercise-order';
import { resolveClientDay } from '../../../plans/infra/prisma/client-routine.prisma';
import {
  attachSessionYoutubeUrls,
  buildSessionMediaLookup,
  buildSessionYoutubeLookup,
} from '../../domain/session-youtube.mapper';
import type {
  CardioSessionItem,
  SessionInstance,
  SessionIntervalLog,
  SessionIsometricItem,
  SessionIsometricSetLog,
  SessionMobilityItem,
  SessionMobilitySetLog,
  SessionPlioItem,
  SessionPlioSetLog,
  SessionSportItem,
  SessionSportLog,
  SessionSportSetLog,
  SessionStartMode,
  SessionStrengthItem,
} from '../../domain/session.entity';

// eslint-disable-next-line max-lines-per-function
export function mapSession(
  row: Prisma.SessionInstanceGetPayload<{ include: ReturnType<typeof sessionInclude> }>,
  groupLookup: Map<number, ExerciseGroupFields> = new Map(),
  lockedFieldsLookup: Map<number, string[]> = new Map(),
  plannedSetsLookup: Map<number, PlannedSetSnapshot[]> = new Map(),
): SessionInstance {
  const readGroup = (sortOrder: number): ExerciseGroupFields =>
    groupLookup.get(sortOrder) ?? { groupId: null, groupType: null };
  const readLockedFields = (sortOrder: number): string[] => lockedFieldsLookup.get(sortOrder) ?? [];
  const readPlannedSets = (sortOrder: number, storedJson: Prisma.JsonValue | null): PlannedSetSnapshot[] => {
    const stored = readPlannedSetsJson(storedJson);
    return stored.length > 0 ? stored : (plannedSetsLookup.get(sortOrder) ?? []);
  };

  const strengthItems: SessionStrengthItem[] = row.items.map((item) => ({
    type: 'strength' as const,
    coachInstructions: item.coachInstructions,
    displayName: item.displayName,
    ...readGroup(item.sortOrder),
    id: item.id,
    lockedFields: readLockedFields(item.sortOrder),
    logs: item.logs.map((L) => ({
      effortRir: L.effortRir,
      effortRpe: toRpeNumber(L.effortRpe),
      repsDone: L.repsDone,
      restSecondsDone: L.restSecondsDone,
      sessionItemId: L.sessionItemId,
      setIndex: L.setIndex,
      weightDoneKg: L.weightDoneKg ? Number(L.weightDoneKg) : null,
    })),
    notes: item.notes,
    plannedSets: readPlannedSets(item.sortOrder, item.plannedSetsJson),
    repsMax: item.repsMax,
    repsMin: item.repsMin,
    restSeconds: item.restSeconds,
    setsPlanned: item.setsPlanned,
    sortOrder: item.sortOrder,
    sourceExerciseId: item.sourceExerciseId,
    targetRir: item.targetRir,
    targetRpe: toRpeNumber(item.targetRpe),
    weightRangeMaxKg: item.weightRangeMaxKg ? Number(item.weightRangeMaxKg) : null,
    weightRangeMinKg: item.weightRangeMinKg ? Number(item.weightRangeMinKg) : null,
    youtubeUrl: null,
  }));

  const plioItems: SessionPlioItem[] = row.plioBlocks.map((b) => ({
    type: 'plio' as const,
    sourceExerciseId: b.sourcePlioExerciseId,
    coachInstructions: b.coachInstructions,
    displayName: b.displayName,
    ...readGroup(b.sortOrder),
    id: b.id,
    lockedFields: readLockedFields(b.sortOrder),
    logs: b.logs.map(
      (l): SessionPlioSetLog => ({
        durationSecondsDone: l.durationSecondsDone,
        effortRpe: toRpeNumber(l.effortRpe),
        repsDone: l.repsDone,
        restSecondsDone: l.restSecondsDone,
        sessionPlioBlockId: l.sessionPlioBlockId,
        setIndex: l.setIndex,
        weightDoneKg: l.weightDoneKg ? Number(l.weightDoneKg) : null,
      }),
    ),
    notes: b.notes,
    plannedSets: readPlannedSets(b.sortOrder, b.plannedSetsJson),
    restSeconds: b.restSeconds,
    roundsPlanned: b.roundsPlanned,
    sortOrder: b.sortOrder,
    targetRpe: toRpeNumber(b.targetRpe),
    workSeconds: b.workSeconds,
    youtubeUrl: null,
  }));

  const mobilityItems: SessionMobilityItem[] = row.mobilityBlocks.map((b) => ({
    type: 'mobility' as const,
    sourceExerciseId: b.sourceMobilityExerciseId,
    coachInstructions: b.coachInstructions,
    displayName: b.displayName,
    ...readGroup(b.sortOrder),
    id: b.id,
    lockedFields: readLockedFields(b.sortOrder),
    logs: b.logs.map(
      (l): SessionMobilitySetLog => ({
        effortRpe: toRpeNumber(l.effortRpe),
        repsDone: l.repsDone,
        restSecondsDone: l.restSecondsDone,
        romDone: l.romDone,
        sessionMobilityBlockId: l.sessionMobilityBlockId,
        setIndex: l.setIndex,
        weightDoneKg: l.weightDoneKg ? Number(l.weightDoneKg) : null,
      }),
    ),
    notes: b.notes,
    plannedSets: readPlannedSets(b.sortOrder, b.plannedSetsJson),
    restSeconds: b.restSeconds,
    roundsPlanned: b.roundsPlanned,
    sortOrder: b.sortOrder,
    targetRpe: toRpeNumber(b.targetRpe),
    workSeconds: b.workSeconds,
    youtubeUrl: null,
  }));

  const isometricItems: SessionIsometricItem[] = row.isometricBlocks.map((b) => ({
    type: 'isometric' as const,
    sourceExerciseId: b.sourceIsometricExerciseId,
    coachInstructions: b.coachInstructions,
    displayName: b.displayName,
    ...readGroup(b.sortOrder),
    id: b.id,
    lockedFields: readLockedFields(b.sortOrder),
    logs: b.logs.map(
      (l): SessionIsometricSetLog => ({
        durationSecondsDone: l.durationSecondsDone,
        effortRpe: toRpeNumber(l.effortRpe),
        restSecondsDone: l.restSecondsDone,
        sessionIsometricBlockId: l.sessionIsometricBlockId,
        setIndex: l.setIndex,
        weightDoneKg: l.weightDoneKg ? Number(l.weightDoneKg) : null,
      }),
    ),
    notes: b.notes,
    plannedSets: readPlannedSets(b.sortOrder, b.plannedSetsJson),
    restSeconds: b.restSeconds ?? null,
    setsPlanned: b.setsPlanned,
    sortOrder: b.sortOrder,
    targetRpe: toRpeNumber(b.targetRpe),
    youtubeUrl: null,
  }));

  const sportItems: SessionSportItem[] = row.sportBlocks.map((b) => {
    const rawLog = b.logs[0];
    const log: SessionSportLog | null = rawLog
      ? {
          avgHeartRate: rawLog.avgHeartRate,
          durationMinutesDone: rawLog.durationMinutesDone,
          effortRpe: toRpeNumber(rawLog.effortRpe),
          sessionSportBlockId: rawLog.sessionSportBlockId,
        }
      : null;
    return {
      type: 'sport' as const,
      sourceExerciseId: b.sourceSportId,
      coachInstructions: b.coachInstructions,
      displayName: b.displayName,
      durationMinutes: b.durationMinutes,
      ...readGroup(b.sortOrder),
      id: b.id,
      lockedFields: readLockedFields(b.sortOrder),
      log,
      notes: b.notes,
      plannedSets: readPlannedSets(b.sortOrder, b.plannedSetsJson),
      setLogs: b.setLogs.map(
        (l): SessionSportSetLog => ({
          distanceDoneMeters: l.distanceDoneMeters,
          durationSecondsDone: l.durationSecondsDone,
          effortRir: l.effortRir,
          effortRpe: toRpeNumber(l.effortRpe),
          heartRateDone: l.heartRateDone,
          heartRateDoneMax: l.heartRateDoneMax,
          hrMaxPctDone: l.hrMaxPctDone,
          hrMaxPctDoneMax: l.hrMaxPctDoneMax,
          hrReservePctDone: l.hrReservePctDone,
          hrReservePctDoneMax: l.hrReservePctDoneMax,
          repsDone: l.repsDone,
          restSecondsDone: l.restSecondsDone,
          romDone: l.romDone,
          sessionSportBlockId: l.sessionSportBlockId,
          setIndex: l.setIndex,
          weightDoneKg: l.weightDoneKg ? Number(l.weightDoneKg) : null,
        }),
      ),
      sortOrder: b.sortOrder,
      targetRpe: toRpeNumber(b.targetRpe),
      youtubeUrl: null,
    };
  });

  const cardioItems: CardioSessionItem[] = row.cardioBlocks.map((b) => ({
    type: 'cardio' as const,
    distanceDoneMeters: b.distanceDoneMeters,
    sourceExerciseId: b.sourceCardioMethodId,
    coachInstructions: b.coachInstructions,
    displayName: b.displayName,
    ...readGroup(b.sortOrder),
    id: b.id,
    intervalLogs: b.intervalLogs.map(
      (l): SessionIntervalLog => ({
        avgHeartRate: l.avgHeartRate,
        avgHeartRateMax: l.avgHeartRateMax,
        distanceDoneMeters: l.distanceDoneMeters,
        durationSecondsDone: l.durationSecondsDone,
        effortRpe: toRpeNumber(l.effortRpe),
        hrMaxPctDone: l.hrMaxPctDone,
        hrMaxPctDoneMax: l.hrMaxPctDoneMax,
        hrReservePctDone: l.hrReservePctDone,
        hrReservePctDoneMax: l.hrReservePctDoneMax,
        intervalIndex: l.intervalIndex,
        restSecondsDone: l.restSecondsDone,
        sessionCardioBlockId: l.sessionCardioBlockId,
      }),
    ),
    lockedFields: readLockedFields(b.sortOrder),
    notes: b.notes,
    plannedSets: readPlannedSets(b.sortOrder, b.plannedSetsJson),
    restSeconds: b.restSeconds,
    roundsPlanned: b.roundsPlanned,
    sortOrder: b.sortOrder,
    targetDistanceMeters: b.targetDistanceMeters,
    targetRpe: toRpeNumber(b.targetRpe),
    workSeconds: b.workSeconds,
    youtubeUrl: null,
  }));

  const items = stampCompletionOrder(
    [...strengthItems, ...plioItems, ...mobilityItems, ...isometricItems, ...sportItems, ...cardioItems].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    ),
    row.exerciseOrderJson,
  );

  return {
    clientId: row.clientId,
    performedDurationSeconds: row.performedDurationSeconds,
    finishComment: row.finishComment,
    finishedAt: row.finishedAt,
    id: row.id,
    isCompleted: row.isCompleted,
    isIncomplete: row.isIncomplete,
    skippedAt: row.skippedAt,
    skipReason: row.skipReason,
    items,
    postFatigue: row.postFatigue,
    postMood: row.postMood,
    postPain: row.postPain,
    preFatigue: row.preFatigue,
    preMotivation: row.preMotivation,
    preRecovery: row.preRecovery,
    sessionDate: row.sessionDate,
    sessionRpe: row.sessionRpe !== null && row.sessionRpe !== undefined ? Number(row.sessionRpe) : null,
    startMode: (row.startMode as SessionStartMode | null) ?? null,
    startedAt: row.startedAt,
    status: row.status,
    templateId: row.sourceTemplateId,
    templateVersion: row.sourceTemplateVersion,
  };
}

export function normalizeText(value: null | string | undefined): null | string {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

export function sessionInclude() {
  return {
    items: {
      orderBy: { sortOrder: 'asc' as const },
      where: { archivedAt: null },
      include: {
        logs: {
          orderBy: { setIndex: 'asc' as const },
        },
      },
    },
    plioBlocks: {
      orderBy: { sortOrder: 'asc' as const },
      where: { archivedAt: null },
      include: {
        logs: { orderBy: { setIndex: 'asc' as const } },
      },
    },
    mobilityBlocks: {
      orderBy: { sortOrder: 'asc' as const },
      where: { archivedAt: null },
      include: {
        logs: { orderBy: { setIndex: 'asc' as const } },
      },
    },
    isometricBlocks: {
      orderBy: { sortOrder: 'asc' as const },
      where: { archivedAt: null },
      include: {
        logs: { orderBy: { setIndex: 'asc' as const } },
      },
    },
    sportBlocks: {
      orderBy: { sortOrder: 'asc' as const },
      where: { archivedAt: null },
      include: {
        logs: true,
        setLogs: { orderBy: { setIndex: 'asc' as const } },
      },
    },
    cardioBlocks: {
      orderBy: { sortOrder: 'asc' as const },
      where: { archivedAt: null },
      include: {
        intervalLogs: {
          orderBy: { intervalIndex: 'asc' as const },
        },
      },
    },
  };
}

export function toDecimal(value: null | number | undefined) {
  return typeof value === 'number' ? new Prisma.Decimal(value) : null;
}

const PLAN_BLOCK_SETS_SELECT = {
  orderBy: { setIndex: 'asc' as const },
};

const PLAN_DAY_GROUP_BLOCKS_INCLUDE = {
  cardioBlocks: {
    select: {
      group: PLAN_EXERCISE_GROUP_INCLUDE,
      lockedFieldsJson: true,
      notes: true,
      restSeconds: true,
      roundsPlanned: true,
      sets: PLAN_BLOCK_SETS_SELECT,
      sortOrder: true,
      targetRpe: true,
      workSeconds: true,
    },
    where: { archivedAt: null },
  },
  exercises: {
    select: {
      group: PLAN_EXERCISE_GROUP_INCLUDE,
      lockedFieldsJson: true,
      notes: true,
      perSetWeightRangesJson: true,
      repsMax: true,
      repsMin: true,
      restSeconds: true,
      sets: PLAN_BLOCK_SETS_SELECT,
      setsPlanned: true,
      sortOrder: true,
      targetRir: true,
      targetRpe: true,
      weightRangeMaxKg: true,
      weightRangeMinKg: true,
    },
    where: { archivedAt: null },
  },
  isometricBlocks: {
    select: {
      group: PLAN_EXERCISE_GROUP_INCLUDE,
      lockedFieldsJson: true,
      notes: true,
      restSeconds: true,
      sets: PLAN_BLOCK_SETS_SELECT,
      setsPlanned: true,
      sortOrder: true,
      targetRpe: true,
    },
    where: { archivedAt: null },
  },
  mobilityBlocks: {
    select: {
      group: PLAN_EXERCISE_GROUP_INCLUDE,
      lockedFieldsJson: true,
      notes: true,
      restSeconds: true,
      roundsPlanned: true,
      sets: PLAN_BLOCK_SETS_SELECT,
      sortOrder: true,
      targetRpe: true,
      workSeconds: true,
    },
    where: { archivedAt: null },
  },
  plioBlocks: {
    select: {
      group: PLAN_EXERCISE_GROUP_INCLUDE,
      lockedFieldsJson: true,
      notes: true,
      restSeconds: true,
      roundsPlanned: true,
      sets: PLAN_BLOCK_SETS_SELECT,
      sortOrder: true,
      targetRpe: true,
      workSeconds: true,
    },
    where: { archivedAt: null },
  },
  sportBlocks: {
    select: {
      durationMinutes: true,
      group: PLAN_EXERCISE_GROUP_INCLUDE,
      lockedFieldsJson: true,
      notes: true,
      sets: PLAN_BLOCK_SETS_SELECT,
      sortOrder: true,
      targetRpe: true,
    },
    where: { archivedAt: null },
  },
} as const;

export async function loadPlanDayGroupLookup(
  prisma: Prisma.TransactionClient,
  planDayId: null | string | undefined,
): Promise<Map<number, ExerciseGroupFields>> {
  const lookups = await loadPlanDayLookups(prisma, planDayId);
  return lookups.groupLookup;
}

async function loadPlanDayLookups(
  prisma: Prisma.TransactionClient,
  planDayId: null | string | undefined,
  version?: number,
): Promise<{
  found: boolean;
  warmups: ClientRoutineWarmup[];
  dayTitle?: string;
  groupLookup: Map<number, ExerciseGroupFields>;
  lockedFieldsLookup: Map<number, string[]>;
  plannedSetsLookup: Map<number, PlannedSetSnapshot[]>;
}> {
  if (!planDayId) {
    return {
      found: false,
      groupLookup: new Map(),
      lockedFieldsLookup: new Map(),
      plannedSetsLookup: new Map(),
      warmups: [],
    };
  }
  const day = await prisma.planDay.findFirst({
    include: {
      ...PLAN_DAY_GROUP_BLOCKS_INCLUDE,
      warmups: CLIENT_WARMUPS_INCLUDE,
      template: { select: { revisions: { where: { version: version ?? -1 }, select: { content: true } } } },
    },
    where: { archivedAt: null, id: planDayId },
  });
  if (!day) {
    return {
      found: false,
      groupLookup: new Map(),
      lockedFieldsLookup: new Map(),
      plannedSetsLookup: new Map(),
      warmups: [],
    };
  }
  const content = day.template?.revisions[0]?.content as
    | { days?: Array<{ dayIndex: number; clientWarmups?: ClientRoutineWarmup[] }> }
    | undefined;
  const saved = content?.days?.find((saved) => saved.dayIndex === day.dayIndex)?.clientWarmups;
  return {
    found: true,
    warmups: saved ?? (await mapClientWarmups(prisma, day.warmups)),
    dayTitle: day.title,
    groupLookup: buildPlanDayGroupLookup(day),
    lockedFieldsLookup: buildPlanDayLockedFieldsLookup(day),
    plannedSetsLookup: buildPlanDayPlannedSetsLookup(day),
  };
}

async function warmupTemplatesDiffer(
  prisma: Prisma.TransactionClient,
  libraryDayId: string,
  copyDayId: string,
): Promise<boolean> {
  const rows = await prisma.planDayWarmup.findMany({
    select: { planDayId: true, warmupTemplateId: true },
    where: { planDayId: { in: [libraryDayId, copyDayId] } },
  });
  const ids = (planDayId: string) =>
    rows
      .filter((row) => row.planDayId === planDayId)
      .map((row) => row.warmupTemplateId)
      .sort();
  const library = ids(libraryDayId);
  const copy = ids(copyDayId);
  return library.length !== copy.length || library.some((id, index) => id !== copy[index]);
}

async function revisionWarmups(
  prisma: Prisma.TransactionClient,
  row: { planDayIndex: number | null; sourceTemplateId: string; sourceTemplateVersion: number },
): Promise<ClientRoutineWarmup[] | null> {
  if (row.planDayIndex == null) return null;
  const revision = await prisma.routineRevision.findUnique({
    select: { content: true },
    where: { templateId_version: { templateId: row.sourceTemplateId, version: row.sourceTemplateVersion } },
  });
  const content = revision?.content as
    | { days?: Array<{ clientWarmups?: ClientRoutineWarmup[]; dayIndex: number }> }
    | undefined;
  return content?.days?.find((day) => day.dayIndex === row.planDayIndex)?.clientWarmups ?? null;
}

/** The microcycle copy for this date. The stored plan day stays the library day. */
async function clientCopyPlanDayId(
  prisma: Prisma.TransactionClient,
  row: { clientId: string; planDayId: string | null; sessionDate: Date; sourceTemplateId: string },
): Promise<string | null> {
  if (!row.planDayId) return null;
  const copy = await resolveClientDay(prisma, row.clientId, row.sourceTemplateId, row.planDayId, row.sessionDate);
  return copy?.planDayId ?? null;
}

export async function mapSessionWithGroups(
  prisma: Prisma.TransactionClient,
  row: Prisma.SessionInstanceGetPayload<{ include: ReturnType<typeof sessionInclude> }>,
): Promise<SessionInstance> {
  // Estas lecturas no dependen entre sí; en serie cada una espera a la anterior.
  const [library, copyPlanDayId, origins, urlLookups] = await Promise.all([
    loadPlanDayLookups(prisma, row.planDayId, row.sourceTemplateVersion),
    clientCopyPlanDayId(prisma, row),
    readSessionOrigins(prisma, [row]),
    loadSessionYoutubeLookup(prisma, row),
  ]);
  const hasCopy = Boolean(copyPlanDayId && copyPlanDayId !== row.planDayId);
  const [copy, diverged] = await Promise.all([
    hasCopy ? loadPlanDayLookups(prisma, copyPlanDayId) : Promise.resolve(null),
    copyPlanDayId && row.planDayId ? warmupTemplatesDiffer(prisma, row.planDayId, copyPlanDayId) : false,
  ]);
  const frozen = library.found ? library.warmups : ((await revisionWarmups(prisma, row)) ?? []);
  const lookups = copy ?? library;
  const session = mapSession(row, lookups.groupLookup, lookups.lockedFieldsLookup, lookups.plannedSetsLookup);
  session.originDate = origins.get(row.id) ?? null;
  session.warmups = diverged && copy ? copy.warmups : frozen;
  const dayTitle = lookups.dayTitle ?? row.planDayTitle;
  if (dayTitle) session.dayTitle = dayTitle;
  return attachSessionYoutubeUrls(session, urlLookups.youtube, urlLookups.media);
}

function uniqueIds(values: Array<null | string | undefined>): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value)))];
}

async function loadSessionYoutubeLookup(
  prisma: Prisma.TransactionClient,
  row: Prisma.SessionInstanceGetPayload<{ include: ReturnType<typeof sessionInclude> }>,
): Promise<{ media: Map<string, string>; youtube: Map<string, string> }> {
  const exerciseIds = uniqueIds(row.items.map((item) => item.sourceExerciseId));
  const cardioIds = uniqueIds(row.cardioBlocks.map((item) => item.sourceCardioMethodId));
  const plioIds = uniqueIds(row.plioBlocks.map((item) => item.sourcePlioExerciseId));
  const mobilityIds = uniqueIds(row.mobilityBlocks.map((item) => item.sourceMobilityExerciseId));
  const isometricIds = uniqueIds(row.isometricBlocks.map((item) => item.sourceIsometricExerciseId));
  const sportIds = uniqueIds(row.sportBlocks.map((item) => item.sourceSportId));
  if (
    exerciseIds.length === 0 &&
    cardioIds.length === 0 &&
    plioIds.length === 0 &&
    mobilityIds.length === 0 &&
    isometricIds.length === 0 &&
    sportIds.length === 0
  ) {
    return { media: new Map(), youtube: new Map() };
  }

  const [exercises, cardioMethods, plioExercises, mobilityExercises, isometricExercises, sports] = await Promise.all([
    exerciseIds.length
      ? prisma.exercise.findMany({
          select: { id: true, mediaUrl: true, youtubeUrl: true },
          where: { id: { in: exerciseIds } },
        })
      : Promise.resolve([]),
    cardioIds.length
      ? prisma.cardioMethod.findMany({
          select: { id: true, mediaUrl: true, youtubeUrl: true },
          where: { id: { in: cardioIds } },
        })
      : Promise.resolve([]),
    plioIds.length
      ? prisma.plioExercise.findMany({
          select: { id: true, mediaUrl: true, youtubeUrl: true },
          where: { id: { in: plioIds } },
        })
      : Promise.resolve([]),
    mobilityIds.length
      ? prisma.mobilityExercise.findMany({
          select: { id: true, mediaUrl: true, youtubeUrl: true },
          where: { id: { in: mobilityIds } },
        })
      : Promise.resolve([]),
    isometricIds.length
      ? prisma.isometricExercise.findMany({
          select: { id: true, mediaUrl: true, youtubeUrl: true },
          where: { id: { in: isometricIds } },
        })
      : Promise.resolve([]),
    sportIds.length
      ? prisma.sport.findMany({ select: { id: true, mediaUrl: true, youtubeUrl: true }, where: { id: { in: sportIds } } })
      : Promise.resolve([]),
  ]);

  const input = {
    cardio: row.cardioBlocks,
    isometric: row.isometricBlocks,
    library: { cardioMethods, exercises, isometricExercises, mobilityExercises, plioExercises, sports },
    mobility: row.mobilityBlocks,
    plio: row.plioBlocks,
    sport: row.sportBlocks,
    strength: row.items,
  };
  return { media: buildSessionMediaLookup(input), youtube: buildSessionYoutubeLookup(input) };
}
