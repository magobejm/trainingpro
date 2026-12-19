import type { QueryClient } from '@tanstack/react-query';
import type { ClientRoutine, ClientRoutineDay } from '@trainerpro/shared';
import {
  clientCalendarEventsQueryOptions,
  clientCalendarSessionsQueryOptions,
  clientPlanDayQueryOptions,
  clientProfileQueryOptions,
  clientRoutineQueryOptions,
  seedTodayPlanDaysFromRoutine,
  sessionQueryOptions,
} from '../client-startup.options';
import { coachClientsQueryOptions, coachTodayAgendaQueryOptions, coachTriageQueryOptions } from '../coach-startup.options';

const day1: ClientRoutineDay = {
  dayIndex: 1,
  exercises: [],
  id: 'day-1',
  notes: null,
  title: 'Pierna',
};

const routine: ClientRoutine = {
  expectedCompletionDays: 7,
  id: 'routine-1',
  name: 'Fuerza',
  objectives: [],
  planDays: [day1],
};

function createFakeQueryClient(existing: Record<string, number>) {
  const setQueryData = jest.fn();
  const getQueryState = jest.fn((key: readonly unknown[]) => {
    const updatedAt = existing[JSON.stringify(key)];
    return updatedAt !== undefined ? { dataUpdatedAt: updatedAt } : undefined;
  });
  return { client: { getQueryState, setQueryData } as unknown as QueryClient, setQueryData };
}

describe('startup queryOptions factories (#220)', () => {
  it('produces consistent client queryKeys and offlineFirst config', () => {
    const auth = { accessToken: 'tok', activeRole: 'client' as const };
    expect(clientProfileQueryOptions('tok').queryKey).toEqual(['clients', 'me', 'profile']);
    expect(clientProfileQueryOptions('tok').networkMode).toBe('offlineFirst');
    expect(clientRoutineQueryOptions('tok').queryKey).toEqual(['clients', 'me', 'routine']);
    expect(clientCalendarEventsQueryOptions(auth, '2026-12-01', '2026-12-28').queryKey).toEqual([
      'clients',
      'me',
      'calendar',
      '2026-12-01',
      '2026-12-28',
    ]);
    expect(clientCalendarSessionsQueryOptions(auth, '2026-12-19', '2026-12-19').queryKey).toEqual([
      'clients',
      'me',
      'sessions',
      '2026-12-19',
      '2026-12-19',
    ]);
    expect(clientPlanDayQueryOptions('tok', 'day-1', null).queryKey).toEqual([
      'clients',
      'me',
      'plan-days',
      'day-1',
      'today',
    ]);
    expect(sessionQueryOptions(auth, 's-1').queryKey).toEqual(['session', 's-1', 'client']);
  });

  it('matches useCoachQuery key shape for coach home queries', () => {
    const auth = { accessToken: 'tok', activeRole: 'coach' as const, userId: 'u-1' };
    expect(coachClientsQueryOptions(auth).queryKey).toEqual(['coach', 'u-1', 'coach', '/clients', undefined, null]);
    expect(coachTodayAgendaQueryOptions(auth, '2026-12-19').queryKey).toEqual([
      'coach',
      'u-1',
      'coach',
      '/calendar?dateFrom=2026-12-19&dateTo=2026-12-19',
      undefined,
      null,
    ]);
    expect(coachTriageQueryOptions(auth).queryKey).toEqual(['coach', 'u-1', 'coach', '/coach/triage', undefined, null]);
  });

  it('seeds today plan-days from routine without overwriting fresher data', () => {
    const fresh = createFakeQueryClient({});
    seedTodayPlanDaysFromRoutine(fresh.client, routine, '2026-12-19');
    expect(fresh.setQueryData).toHaveBeenCalledWith(['clients', 'me', 'plan-days', 'day-1', 'today'], day1);
    expect(fresh.setQueryData).toHaveBeenCalledWith(['clients', 'me', 'plan-days', 'day-1', '2026-12-19'], day1);

    const existing = createFakeQueryClient({
      [JSON.stringify(['clients', 'me', 'plan-days', 'day-1', '2026-12-19'])]: 5000,
    });
    seedTodayPlanDaysFromRoutine(existing.client, routine, '2026-12-19');
    expect(existing.setQueryData).toHaveBeenCalledTimes(1);
    expect(existing.setQueryData).toHaveBeenCalledWith(['clients', 'me', 'plan-days', 'day-1', 'today'], day1);
  });
});
