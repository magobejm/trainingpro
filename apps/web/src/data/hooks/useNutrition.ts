import { useMutation, useQueries, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { createApiClient } from '../api-client';
import { useAuth } from './use-api-auth';
import type {
  CheckpointWriteInput,
  MealWriteInput,
  NutritionCheckpoint,
  NutritionMeal,
  NutritionPlan,
  PlanWriteInput,
} from '../../screens/coach/nutrition/nutrition.types';

type ListResponse<T> = { items: T[] };

export function nutritionPlansQueryKey(role: string | null | undefined, userId: string | null | undefined) {
  return ['nutrition', 'plans', role, userId] as const;
}

export async function fetchNutritionPlans(auth: NonNullable<ReturnType<typeof useAuth>>): Promise<NutritionPlan[]> {
  const response = await createApiClient(auth).get<ListResponse<NutritionPlan>>('/nutrition/plans');
  return response.items;
}

export function useNutritionMealsQuery(enabled = true): UseQueryResult<NutritionMeal[], Error> {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth) && enabled,
    queryFn: async () => {
      const response = await createApiClient(auth!).get<ListResponse<NutritionMeal>>('/nutrition/meals');
      return response.items;
    },
    queryKey: ['nutrition', 'meals', auth?.activeRole, auth?.userId],
  });
}

export function useCreateMealMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: MealWriteInput) => createApiClient(auth!).post<NutritionMeal>('/nutrition/meals', input),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['nutrition', 'meals'] }),
  });
}

export function useUpdateMealMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { mealId: string; payload: Partial<MealWriteInput> }) =>
      createApiClient(auth!).patch<NutritionMeal>(`/nutrition/meals/${input.mealId}`, input.payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['nutrition', 'meals'] }),
  });
}

export function useDeleteMealMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (mealId: string) => createApiClient(auth!).delete(`/nutrition/meals/${mealId}`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['nutrition', 'meals'] }),
  });
}

export function useNutritionPlansQuery(): UseQueryResult<NutritionPlan[], Error> {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth),
    queryFn: () => fetchNutritionPlans(auth!),
    queryKey: nutritionPlansQueryKey(auth?.activeRole, auth?.userId),
  });
}

export function useCreatePlanMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PlanWriteInput) => createApiClient(auth!).post<NutritionPlan>('/nutrition/plans', input),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['nutrition', 'plans'] }),
  });
}

export function useUpdatePlanMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { payload: Partial<PlanWriteInput>; planId: string }) =>
      createApiClient(auth!).patch<NutritionPlan>(`/nutrition/plans/${input.planId}`, input.payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['nutrition'] }),
  });
}

export function useDeletePlanMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (planId: string) => createApiClient(auth!).delete(`/nutrition/plans/${planId}`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['nutrition', 'plans'] }),
  });
}

export function useAssignPlanMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { clientId: string; planId: string }) =>
      createApiClient(auth!).post<NutritionPlan>(`/nutrition/plans/${input.planId}/assign`, {
        clientId: input.clientId,
      }),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['nutrition'] });
      void queryClient.invalidateQueries({ queryKey: ['nutrition', 'client-plans', variables.clientId] });
    },
  });
}

export function useUnassignNutritionPlansMutation(clientId: string) {
  const auth = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => createApiClient(auth!).delete(`/nutrition/clients/${clientId}/plans`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['nutrition'] });
      void queryClient.invalidateQueries({ queryKey: ['nutrition', 'client-plans', clientId] });
    },
  });
}

export function useClientsNutritionPlansQuery(clientIds: string[]): {
  data: Record<string, string>;
  isError: boolean;
  isLoading: boolean;
  pendingClientIds: Set<string>;
} {
  const auth = useAuth();
  const results = useQueries({
    queries: clientIds.map((clientId) => ({
      enabled: Boolean(auth) && Boolean(clientId),
      queryFn: async () => {
        const path = `/nutrition/clients/${clientId}/plans`;
        const response = await createApiClient(auth!).get<ListResponse<NutritionPlan>>(path);
        return response.items;
      },
      queryKey: ['nutrition', 'client-plans', clientId, auth?.activeRole, auth?.userId],
    })),
  });
  const data: Record<string, string> = {};
  const pendingClientIds = new Set<string>();
  clientIds.forEach((clientId, index) => {
    const result = results[index];
    const name = result?.data?.[0]?.name;
    if (name) data[clientId] = name;
    else if (result?.isLoading) pendingClientIds.add(clientId);
  });
  return {
    data,
    isError: results.some((result) => result.isError),
    isLoading: results.some((result) => result.isLoading),
    pendingClientIds,
  };
}

export function useClientNutritionPlansQuery(clientId: string): UseQueryResult<NutritionPlan[], Error> {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth) && Boolean(clientId),
    queryFn: async () => {
      const response = await createApiClient(auth!).get<ListResponse<NutritionPlan>>(`/nutrition/clients/${clientId}/plans`);
      return response.items;
    },
    queryKey: ['nutrition', 'client-plans', clientId, auth?.activeRole, auth?.userId],
  });
}

export function useNutritionCheckpointsQuery(planId: string): UseQueryResult<NutritionCheckpoint[], Error> {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth) && Boolean(planId),
    queryFn: async () => {
      const response = await createApiClient(auth!).get<ListResponse<NutritionCheckpoint>>(
        `/nutrition/plans/${planId}/checkpoints`,
      );
      return response.items;
    },
    queryKey: ['nutrition', 'checkpoints', planId, auth?.activeRole, auth?.userId],
  });
}

export function useNutritionAdherenceQuery(clientId: string, from: string, to: string) {
  const auth = useAuth();
  return useQuery({
    enabled: Boolean(auth) && Boolean(clientId),
    queryFn: () =>
      createApiClient(auth!).get<NutritionAdherence>(`/nutrition/clients/${clientId}/adherence?from=${from}&to=${to}`),
    queryKey: ['nutrition', 'adherence', clientId, from, to, auth?.userId],
  });
}

export type NutritionAdherenceMeal = {
  aiEstimate: { carbsG: number; fatG: number; kcal: number; proteinG: number } | null;
  comment: string | null;
  eatenItems: Array<{ amount: number; foodId: string; name: string; servingUnit: string | null }>;
  mealKey: string;
  mealName: string;
  photoUrl: string | null;
  status: 'CHANGED' | 'DONE' | 'SKIPPED';
};

export type NutritionAdherenceDay = {
  changed: number;
  date: string;
  done: number;
  expected: number;
  meals: NutritionAdherenceMeal[];
  percent: number | null;
};

export type NutritionAdherence = {
  days: NutritionAdherenceDay[];
  summary: { changed: number; done: number; expected: number; percent: number | null };
};

export function useCreateCheckpointMutation() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { payload: CheckpointWriteInput; planId: string }) =>
      createApiClient(auth!).post<NutritionCheckpoint>(`/nutrition/plans/${input.planId}/checkpoints`, input.payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['nutrition', 'checkpoints', variables.planId] });
      void queryClient.invalidateQueries({ queryKey: ['nutrition', 'plans'] });
      void queryClient.invalidateQueries({ queryKey: ['nutrition', 'client-plans'] });
    },
  });
}
