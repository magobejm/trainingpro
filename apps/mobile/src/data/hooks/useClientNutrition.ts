import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { createApiClient } from '../api-client';
import { useAuth } from './use-api-auth';
import { QUERY_CACHE_MS } from '../query-persistence';

export type NutritionConsideration = {
  code: string;
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  tone: 'bad' | 'good' | 'neutral';
  values?: { x?: number };
  variant: number;
};

export type NutritionPlanType = 'ESTRUCTURADO' | 'LIBRE';

export type NutritionCheckpoint = {
  content: unknown;
  createdAt: string;
  endDate: null | string;
  id: string;
  note: null | string;
  planId: string;
  planName: null | string;
  setupData: unknown;
  startDate: null | string;
};

export type NutritionPlan = {
  assignedAt?: string;
  checkpoints: NutritionCheckpoint[];
  clientId: null | string;
  content: unknown;
  description: null | string;
  id: string;
  name: string;
  setupData: unknown;
  sourcePlanId: null | string;
  strategy: null | string;
  type: NutritionPlanType;
};

export type ClientNutrition = {
  estructuradoPlan?: NutritionPlan;
  foods?: Array<{
    caloriesKcal?: number | null;
    carbsG?: number | null;
    considerations?: NutritionConsideration[];
    fatG?: number | null;
    foodCategory?: string | null;
    id: string;
    name: string;
    proteinG?: number | null;
    servingUnit?: string | null;
  }>;
  librePlan?: NutritionPlan;
  meals?: Array<{
    considerations?: NutritionConsideration[];
    id: string;
    ingredients?: Array<{
      amountGrams: number;
      food: {
        caloriesKcal?: number | null;
        carbsG?: number | null;
        fatG?: number | null;
        foodCategory?: string | null;
        id: string;
        name?: string;
        proteinG?: number | null;
        servingUnit?: string | null;
      };
      foodId: string;
    }>;
    name: string;
  }>;
};

export const CLIENT_NUTRITION_STALE_MS = 5 * 60_000;
const NUTRITION_KEY = ['clients', 'me', 'nutrition'] as const;

export function clientNutritionQueryOptions(auth: ReturnType<typeof useAuth>) {
  return {
    enabled: Boolean(auth),
    gcTime: QUERY_CACHE_MS,
    networkMode: 'offlineFirst' as const,
    queryFn: () => fetchClientNutrition(auth),
    queryKey: NUTRITION_KEY,
    staleTime: CLIENT_NUTRITION_STALE_MS,
  };
}

export function useClientNutritionQuery(): UseQueryResult<ClientNutrition, Error> {
  const auth = useAuth();
  return useQuery(clientNutritionQueryOptions(auth));
}

async function fetchClientNutrition(auth: ReturnType<typeof useAuth>): Promise<ClientNutrition> {
  if (!auth) throw new Error('Missing authenticated context');
  return createApiClient(auth).get<ClientNutrition>('/clients/me/nutrition');
}
