import { INCIDENT_OVERDUE_DAYS } from './coach-home-rules';

/** Recuento del centro de mando del coach, común a web y mobile. */
export const TRIAGE_SNOOZE_DAYS = 7;

export type TriageCategoryId =
  | 'adherence'
  | 'calls'
  | 'chat'
  | 'followups'
  | 'incidents'
  | 'mood'
  | 'nutrition'
  | 'overdue'
  | 'reports'
  | 'routines'
  | 'wearables';

export type TriageTabId = 'chat' | 'motivation' | 'plan';

export const SNOOZABLE_CATEGORIES = ['adherence', 'incidents', 'nutrition', 'reports', 'routines'] as const;
export type SnoozableCategory = (typeof SNOOZABLE_CATEGORIES)[number];

export const TRIAGE_TABS: ReadonlyArray<{ categories: TriageCategoryId[]; id: TriageTabId }> = [
  { categories: ['followups', 'chat', 'incidents', 'calls', 'overdue'], id: 'chat' },
  { categories: ['mood', 'adherence', 'reports', 'wearables'], id: 'motivation' },
  { categories: ['routines', 'nutrition'], id: 'plan' },
];

type Dated = { createdAt?: string };

export type TriageCountSource = {
  adherence?: unknown[];
  calls?: unknown[];
  chat?: unknown[];
  followups?: unknown[];
  incidents?: Dated[];
  mood?: unknown[];
  nutrition?: unknown[];
  reports?: unknown[];
  routines?: unknown[];
  wearableSignals?: unknown[];
};

export function splitIncidentsByAge<T extends Dated>(incidents: T[] | undefined, now = new Date()) {
  const overdue: T[] = [];
  const recent: T[] = [];
  for (const incident of incidents ?? []) {
    const age = incident.createdAt ? Math.floor((now.getTime() - Date.parse(incident.createdAt)) / 86_400_000) : 0;
    (age > INCIDENT_OVERDUE_DAYS ? overdue : recent).push(incident);
  }
  return { overdue, recent };
}

export function categoryCount(data: TriageCountSource | undefined, id: TriageCategoryId, now = new Date()): number {
  if (!data) return 0;
  if (id === 'incidents') return splitIncidentsByAge(data.incidents, now).recent.length;
  if (id === 'overdue') return splitIncidentsByAge(data.incidents, now).overdue.length;
  if (id === 'wearables') return data.wearableSignals?.length ?? 0;
  return data[id]?.length ?? 0;
}

/** Suma solo las categorías que no están plegadas. */
export function openCount(
  data: TriageCountSource | undefined,
  categories: TriageCategoryId[],
  collapsed: string[],
  now = new Date(),
): number {
  return categories.reduce((sum, id) => sum + (collapsed.includes(id) ? 0 : categoryCount(data, id, now)), 0);
}

export function totalOpenCount(data: TriageCountSource | undefined, collapsed: string[], now = new Date()): number {
  return TRIAGE_TABS.reduce((sum, tab) => sum + openCount(data, tab.categories, collapsed, now), 0);
}

/** El total sin la cola de atrasadas. */
export function todayOpenCount(data: TriageCountSource | undefined, collapsed: string[], now = new Date()): number {
  return totalOpenCount(data, [...collapsed, 'overdue'], now);
}
