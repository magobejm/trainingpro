export type SessionPlannedSet = {
  advancedTechnique: null | string;
  distanceMeters?: null | number;
  durationSeconds?: null | number;
  fcMaxPct?: null | number;
  fcReservePct?: null | number;
  heartRate?: null | number;
  note: null | string;
  reps?: null | number;
  restSeconds?: null | number;
  rir?: null | number;
  rom?: null | string;
  rpe?: null | number;
  setIndex: number;
  weightKg?: null | number;
};

export type SessionSetLog = {
  effortRir: null | number;
  effortRpe: null | number;
  repsDone: null | number;
  restSecondsDone: null | number;
  setIndex: number;
  sessionItemId: string;
  weightDoneKg: null | number;
};

export type ExerciseGroupFields = {
  groupId: null | string;
  groupType: 'CIRCUIT' | 'SUPERSET' | null;
};

export type SessionStrengthItem = {
  type: 'strength';
  coachInstructions: null | string;
  displayName: string;
  groupId: null | string;
  groupType: 'CIRCUIT' | 'SUPERSET' | null;
  id: string;
  lockedFields: string[];
  logs: SessionSetLog[];
  notes: null | string;
  plannedSets: SessionPlannedSet[];
  repsMax: null | number;
  repsMin: null | number;
  restSeconds: null | number;
  setsPlanned: null | number;
  sortOrder: number;
  sourceExerciseId: null | string;
  targetRir: null | number;
  targetRpe: null | number;
  weightRangeMaxKg: null | number;
  weightRangeMinKg: null | number;
  mediaUrl?: null | string;
  youtubeUrl: null | string;
};

export type ExerciseHistoryEntry = Omit<import('@trainerpro/shared').ExerciseHistoryEntry, 'sessionDate'> & {
  sessionDate: Date;
};

export type SessionPlioSetLog = {
  durationSecondsDone: null | number;
  effortRpe: null | number;
  repsDone: null | number;
  restSecondsDone: null | number;
  sessionPlioBlockId: string;
  setIndex: number;
  weightDoneKg: null | number;
};

export type SessionMobilitySetLog = {
  effortRpe: null | number;
  repsDone: null | number;
  restSecondsDone: null | number;
  romDone: null | string;
  sessionMobilityBlockId: string;
  setIndex: number;
  weightDoneKg: null | number;
};

export type SessionIsometricSetLog = {
  durationSecondsDone: null | number;
  effortRpe: null | number;
  restSecondsDone: null | number;
  sessionIsometricBlockId: string;
  setIndex: number;
  weightDoneKg: null | number;
};

export type SessionSportLog = {
  avgHeartRate: null | number;
  durationMinutesDone: null | number;
  effortRpe: null | number;
  sessionSportBlockId: string;
};

export type SessionSportSetLog = {
  distanceDoneMeters?: null | number;
  durationSecondsDone: null | number;
  effortRir: null | number;
  effortRpe: null | number;
  heartRateDone: null | number;
  heartRateDoneMax?: null | number;
  hrMaxPctDone: null | number;
  hrMaxPctDoneMax?: null | number;
  hrReservePctDone: null | number;
  hrReservePctDoneMax?: null | number;
  repsDone: null | number;
  restSecondsDone: null | number;
  romDone: null | string;
  sessionSportBlockId: string;
  setIndex: number;
  weightDoneKg: null | number;
};

export type SessionPlioItem = {
  type: 'plio';
  sourceExerciseId?: null | string;
  coachInstructions: null | string;
  displayName: string;
  groupId: null | string;
  groupType: 'CIRCUIT' | 'SUPERSET' | null;
  id: string;
  lockedFields: string[];
  logs: SessionPlioSetLog[];
  notes: null | string;
  plannedSets: SessionPlannedSet[];
  restSeconds: number;
  roundsPlanned: number;
  sortOrder: number;
  targetRpe: null | number;
  workSeconds: number;
  mediaUrl?: null | string;
  youtubeUrl: null | string;
};

export type SessionMobilityItem = {
  type: 'mobility';
  sourceExerciseId?: null | string;
  coachInstructions: null | string;
  displayName: string;
  groupId: null | string;
  groupType: 'CIRCUIT' | 'SUPERSET' | null;
  id: string;
  lockedFields: string[];
  logs: SessionMobilitySetLog[];
  notes: null | string;
  plannedSets: SessionPlannedSet[];
  restSeconds: number;
  roundsPlanned: number;
  sortOrder: number;
  targetRpe: null | number;
  workSeconds: number;
  mediaUrl?: null | string;
  youtubeUrl: null | string;
};

export type SessionIsometricItem = {
  type: 'isometric';
  sourceExerciseId?: null | string;
  coachInstructions: null | string;
  displayName: string;
  groupId: null | string;
  groupType: 'CIRCUIT' | 'SUPERSET' | null;
  id: string;
  lockedFields: string[];
  logs: SessionIsometricSetLog[];
  notes: null | string;
  plannedSets: SessionPlannedSet[];
  restSeconds: null | number;
  setsPlanned: null | number;
  sortOrder: number;
  targetRpe: null | number;
  mediaUrl?: null | string;
  youtubeUrl: null | string;
};

export type SessionSportItem = {
  type: 'sport';
  sourceExerciseId?: null | string;
  coachInstructions: null | string;
  displayName: string;
  durationMinutes: number;
  groupId: null | string;
  groupType: 'CIRCUIT' | 'SUPERSET' | null;
  id: string;
  lockedFields: string[];
  log: SessionSportLog | null;
  notes: null | string;
  plannedSets: SessionPlannedSet[];
  setLogs: SessionSportSetLog[];
  sortOrder: number;
  targetRpe: null | number;
  mediaUrl?: null | string;
  youtubeUrl: null | string;
};

export type SessionBlockItem = {
  type: 'isometric' | 'mobility' | 'plio' | 'sport';
  displayName: string;
  id: string;
  meta: string;
  sortOrder: number;
};

export type SessionIntervalLog = {
  avgHeartRate: null | number;
  avgHeartRateMax?: null | number;
  distanceDoneMeters: null | number;
  durationSecondsDone: null | number;
  effortRpe: null | number;
  hrMaxPctDone?: null | number;
  hrMaxPctDoneMax?: null | number;
  hrReservePctDone?: null | number;
  hrReservePctDoneMax?: null | number;
  intervalIndex: number;
  restSecondsDone: null | number;
  sessionCardioBlockId: string;
};

export type CardioSessionItem = {
  type: 'cardio';
  distanceDoneMeters?: null | number;
  sourceExerciseId?: null | string;
  coachInstructions: null | string;
  displayName: string;
  groupId: null | string;
  groupType: 'CIRCUIT' | 'SUPERSET' | null;
  id: string;
  intervalLogs: SessionIntervalLog[];
  lockedFields: string[];
  notes: null | string;
  plannedSets: SessionPlannedSet[];
  restSeconds: number;
  roundsPlanned: number;
  sortOrder: number;
  targetDistanceMeters: null | number;
  targetRpe: null | number;
  workSeconds: number;
  mediaUrl?: null | string;
  youtubeUrl: null | string;
};

export type SessionItem = (
  | CardioSessionItem
  | SessionIsometricItem
  | SessionMobilityItem
  | SessionPlioItem
  | SessionSportItem
  | SessionStrengthItem
) & {
  completionOrder?: null | number;
};

export type SessionStartMode = 'INTERACTIVE' | 'TIMER';

export type SessionInstance = {
  originDate?: string | null;
  skippedAt?: Date | null;
  skipReason?: string | null;
  dayTitle?: string;
  warmups?: import('@trainerpro/shared').ClientRoutineWarmup[];
  clientId: string;
  performedDurationSeconds?: null | number;
  finishComment: null | string;
  finishedAt: Date | null;
  id: string;
  isCompleted: boolean;
  isIncomplete: boolean;
  items: SessionItem[];
  postFatigue: null | number;
  postMood: null | number;
  postPain: null | number;
  preFatigue: null | number;
  preMotivation: null | number;
  preRecovery: null | number;
  sessionDate: Date;
  sessionRpe: null | number;
  startMode: null | SessionStartMode;
  startedAt: Date | null;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING';
  templateId: string;
  templateVersion: number;
};
