import type { PersistedClient } from '@tanstack/react-query-persist-client';
import { prunePersistedClient, shouldPersistQuery } from '../query-persistence';

function queryEntry(queryKey: readonly unknown[], dataUpdatedAt: number) {
  return {
    queryHash: JSON.stringify(queryKey),
    queryKey,
    state: { data: {}, dataUpdatedAt, status: 'success' },
  };
}

it('keeps the offline whitelist including profile and drops batches or tokens', () => {
  expect(shouldPersistQuery(['clients', 'me', 'profile'])).toBe(true);
  expect(shouldPersistQuery(['clients', 'me', 'profile', 'extra'])).toBe(false);
  expect(shouldPersistQuery(['clients', 'me', 'routine'])).toBe(true);
  expect(shouldPersistQuery(['clients', 'me', 'plan-days', 'day-1', 'today'])).toBe(true);
  expect(shouldPersistQuery(['clients', 'me', 'plan-days', 'batch', 'a@2026-12-19'])).toBe(false);
  expect(shouldPersistQuery(['clients', 'me', 'calendar', '2026-10-19', '2026-10-25'])).toBe(true);
  expect(shouldPersistQuery(['clients', 'me', 'sessions', '2026-10-19', '2026-10-25'])).toBe(true);
  expect(shouldPersistQuery(['clients', 'me', 'nutrition'])).toBe(true);
  expect(shouldPersistQuery(['clients', 'me', 'neat-logs', '2026-10-24'])).toBe(true);
  expect(shouldPersistQuery(['session', 'session-1', 'client'])).toBe(true);
  expect(shouldPersistQuery(['clients', 'me', 'nutrition', 'foods', 'avena'])).toBe(false);
  expect(shouldPersistQuery(['clients', 'me', 'routine', 'token'])).toBe(false);
});

it('drops plan-days batches and caps plan-days and calendar entries by recency (#220)', () => {
  const planDayEntries = Array.from({ length: 15 }, (_, index) =>
    queryEntry(['clients', 'me', 'plan-days', `day-${index}`, 'today'], 100 + index),
  );
  const calendarEntries = Array.from({ length: 6 }, (_, index) =>
    queryEntry(['clients', 'me', 'calendar', `2026-10-0${index + 1}`, `2026-10-1${index}`], 200 + index),
  );
  const client = {
    buster: '',
    clientState: {
      mutations: [],
      queries: [
        queryEntry(['clients', 'me', 'profile'], 1),
        queryEntry(['clients', 'me', 'routine'], 1),
        queryEntry(['clients', 'me', 'plan-days', 'batch', 'old'], 9999),
        ...planDayEntries,
        ...calendarEntries,
      ],
    },
    timestamp: 1000,
  } as unknown as PersistedClient;

  const pruned = prunePersistedClient(client);
  const keys = pruned.clientState.queries.map((entry) => entry.queryKey);

  expect(keys).toContainEqual(['clients', 'me', 'profile']);
  expect(keys).toContainEqual(['clients', 'me', 'routine']);
  expect(keys.filter((key) => key[2] === 'plan-days' && key[3] === 'batch')).toHaveLength(0);

  const keptPlanDays = keys.filter((key) => key[2] === 'plan-days');
  expect(keptPlanDays).toHaveLength(12);
  expect(keptPlanDays).toContainEqual(['clients', 'me', 'plan-days', 'day-14', 'today']);
  expect(keptPlanDays).not.toContainEqual(['clients', 'me', 'plan-days', 'day-0', 'today']);

  const keptCalendars = keys.filter((key) => key[2] === 'calendar');
  expect(keptCalendars).toHaveLength(4);
  expect(keptCalendars).toContainEqual(['clients', 'me', 'calendar', '2026-10-06', '2026-10-15']);
  expect(keptCalendars).not.toContainEqual(['clients', 'me', 'calendar', '2026-10-01', '2026-10-10']);
});
