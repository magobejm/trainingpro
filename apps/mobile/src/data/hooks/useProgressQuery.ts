import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { createApiClient } from '../api-client';
import { useAuth } from './use-api-auth';

export type ProgressOverviewView = {
  cardioWeekly: CardioWeeklyPoint[];
  srpeWeekly: SrpeWeeklyPoint[];
  strengthWeekly: StrengthWeeklyPoint[];
};

export type StrengthWeeklyPoint = {
  maxWeightKg: null | number;
  muscleGroup: string;
  totalReps: null | number;
  totalSets: number;
  volumeKg: null | number;
  weekStart: string;
};

export type CardioWeeklyPoint = {
  avgHeartRate: null | number;
  avgRpe: null | number;
  methodType: string;
  totalDistanceMeters: null | number;
  totalDurationSeconds: null | number;
  weekStart: string;
};

export type SrpeWeeklyPoint = {
  totalSrpe: null | number;
  weekStart: string;
};

type QueryInput = {
  from: string;
  to: string;
};

export const PROGRESS_OVERVIEW_STALE_MS = 2 * 60_000;

export function buildDefaultProgressRange(mode: 'progress' | 'volume' = 'progress', today: Date = new Date()): QueryInput {
  const to = new Date(today);
  const from = new Date(to);
  const days = mode === 'volume' ? 28 : 56;
  from.setDate(from.getDate() - days);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function progressOverviewQueryOptions(auth: ReturnType<typeof useAuth>, input: QueryInput) {
  return {
    enabled: Boolean(auth),
    queryFn: () => fetchProgressOverview(auth, input),
    queryKey: ['progress', 'overview', input.from, input.to, auth?.activeRole] as const,
    staleTime: PROGRESS_OVERVIEW_STALE_MS,
  };
}

export function useProgressOverviewQuery(input: QueryInput): UseQueryResult<ProgressOverviewView, Error> {
  const auth = useAuth();
  return useQuery(progressOverviewQueryOptions(auth, input));
}

async function fetchProgressOverview(auth: ReturnType<typeof useAuth>, input: QueryInput): Promise<ProgressOverviewView> {
  if (!auth) {
    throw new Error('Missing authenticated context');
  }
  const query = new URLSearchParams({ from: input.from, to: input.to });
  return createApiClient(auth).get<ProgressOverviewView>(`/progress/overview?${query}`);
}
