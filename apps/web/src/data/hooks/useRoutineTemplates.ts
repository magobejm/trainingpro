import { useFeedbackMutation } from './useFeedbackMutation';
import { useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { createApiClient } from '../api-client';
import { useAuth } from './use-api-auth';

/* ── Types ── */

export type RoutineStrengthBlockInput = {
  displayName: string;
  exerciseLibraryId?: null | string;
  fieldModes: { fieldKey: string; mode: 'CLIENT_INPUT' | 'COACH_INPUT' | 'HIDDEN' }[];
  notes?: null | string;
  perSetWeightRanges?: { maxKg: null | number; minKg: null | number }[];
  progressionRule?: null | unknown;
  repsMax?: null | number;
  repsMin?: null | number;
  restSeconds?: null | number;
  setsPlanned?: null | number;
  sortOrder: number;
  targetRir?: null | number;
  targetRpe?: null | number;
  weightRangeMaxKg?: null | number;
  weightRangeMinKg?: null | number;
};

export type RoutineCardioBlockInput = {
  cardioMethodLibraryId?: null | string;
  displayName: string;
  fieldModes: { fieldKey: string; mode: 'CLIENT_INPUT' | 'COACH_INPUT' | 'HIDDEN' }[];
  methodType: string;
  notes?: null | string;
  restSeconds: number;
  roundsPlanned: number;
  sortOrder: number;
  targetDistanceMeters?: null | number;
  targetRpe?: null | number;
  workSeconds: number;
};

export type RoutinePlioBlockInput = {
  displayName: string;
  notes?: null | string;
  plioExerciseLibraryId?: null | string;
  restSeconds: number;
  roundsPlanned: number;
  sortOrder: number;
  targetRpe?: null | number;
  workSeconds: number;
};

export type RoutineMobilityBlockInput = {
  displayName: string;
  notes?: null | string;
  restSeconds: number;
  roundsPlanned: number;
  sortOrder: number;
  targetRpe?: null | number;
  mobilityExerciseLibraryId?: null | string;
  workSeconds: number;
};

export type RoutineSportBlockInput = {
  displayName: string;
  durationMinutes: number;
  notes?: null | string;
  sortOrder: number;
  sportLibraryId?: null | string;
  targetRpe?: null | number;
};

export type RoutineDayInput = {
  cardioBlocks?: RoutineCardioBlockInput[];
  dayIndex: number;
  exercises?: RoutineStrengthBlockInput[];
  plioBlocks?: RoutinePlioBlockInput[];
  sportBlocks?: RoutineSportBlockInput[];
  title: string;
  mobilityBlocks?: RoutineMobilityBlockInput[];
  warmupTemplates?: Array<{ id: string; name: string }>;
};

export type RoutineNeatInput = {
  title: string;
  description?: string;
};

export type UpsertRoutineInput = {
  clientSaveId?: string;
  days: RoutineDayInput[];
  expectedCompletionDays?: null | number;
  expectedTemplateVersion?: number;
  mesocycleMicrocycles?: null | number;
  name: string;
  neats?: RoutineNeatInput[];
  objectiveIds?: string[];
};

export type RoutineTemplateView = {
  assignedClientsCount?: number;
  coachMembershipId: null | string;
  days: RoutineDayInput[];
  expectedCompletionDays?: null | number;
  id: string;
  isAssigned?: boolean;
  mesocycleMicrocycles?: null | number;
  name: string;
  neats?: RoutineNeatInput[];
  objectiveIds?: string[];
  objectives?: Array<{
    code: string;
    id: string;
    isDefault: boolean;
    label: string;
    sortOrder: number;
  }>;
  scope: 'COACH' | 'GLOBAL';
  templateVersion: number;
};

type ListResponse = { items: RoutineTemplateView[] };

/* ── Hooks ── */

export function useRoutineTemplatesQuery(options?: { summary?: boolean }) {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth),
    queryFn: () => listRoutines(auth, options),
    queryKey: ['routine-templates', auth?.userId, auth?.activeRole, options?.summary],
  });
}

/** Full detail of one template (the planner only hydrates the template being opened). */
export function useRoutineTemplateDetailQuery(templateId: null | string | undefined) {
  const auth = useAuth();
  const id = templateId?.trim() ?? '';
  return useQuery({
    enabled: Boolean(auth) && id.length > 0,
    queryFn: () => createApiClient(auth!).get<RoutineTemplateView>(`/plans/templates/routines/${id}`),
    queryKey: ['routine-templates', auth?.userId, auth?.activeRole, 'detail', id],
  });
}

export function useCreateRoutineTemplateMutation() {
  const auth = useAuth();
  const qc = useQueryClient();
  return useFeedbackMutation({
    mutationFn: (input: UpsertRoutineInput) => createRoutine(auth, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['routine-templates'] });
    },
  });
}

export function useUpdateRoutineTemplateMutation(templateId: string) {
  const auth = useAuth();
  const qc = useQueryClient();
  return useFeedbackMutation({
    mutationFn: (input: UpsertRoutineInput & { templateId?: string }) => {
      const { templateId: override, ...body } = input;
      return updateRoutine(auth, override || templateId, body);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['routine-templates'] });
    },
  });
}

export function useDeleteRoutineTemplateMutation() {
  const auth = useAuth();
  const qc = useQueryClient();
  return useFeedbackMutation({
    mutationFn: (templateId: string) => deleteRoutine(auth, templateId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['routine-templates'] });
    },
  });
}

/* ── Routine Objectives catalog ── */

export type RoutineObjectiveView = {
  code: string;
  id: string;
  isDefault: boolean;
  label: string;
  sortOrder: number;
};

type ListRoutineObjectivesResponse = { items: RoutineObjectiveView[] };

export function useRoutineObjectivesQuery(): UseQueryResult<RoutineObjectiveView[], Error> {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth),
    queryFn: () => fetchRoutineObjectives(auth),
    queryKey: ['routine-objectives', auth?.activeRole, auth?.userId],
  });
}

async function fetchRoutineObjectives(auth: Auth): Promise<RoutineObjectiveView[]> {
  if (!auth) throw new Error('Missing authenticated context');
  const res = await createApiClient(auth).get<ListRoutineObjectivesResponse>('/plans/templates/routines/catalog/objectives');
  return res.items.sort((a, b) => a.label.localeCompare(b.label, 'es'));
}

/* ── Auth helper ── */

/* ── API calls ── */

type Auth = ReturnType<typeof useAuth>;

async function createRoutine(auth: Auth, input: UpsertRoutineInput) {
  if (!auth) throw new Error('Missing authenticated context');
  return createApiClient(auth).post<RoutineTemplateView>('/plans/templates/routines', input);
}

async function listRoutines(auth: Auth, options?: { summary?: boolean }): Promise<RoutineTemplateView[]> {
  if (!auth) throw new Error('Missing authenticated context');
  const res = await createApiClient(auth).get<ListResponse>(
    '/plans/templates/routines',
    options?.summary ? { summary: 'true' } : undefined,
  );
  return res.items;
}

async function updateRoutine(auth: Auth, templateId: string, input: UpsertRoutineInput) {
  if (!auth) throw new Error('Missing authenticated context');
  return createApiClient(auth).patch<RoutineTemplateView>(`/plans/templates/routines/${templateId}`, input);
}

async function deleteRoutine(auth: Auth, templateId: string) {
  if (!auth) throw new Error('Missing authenticated context');
  return createApiClient(auth).delete(`/plans/templates/routines/${templateId}`);
}
