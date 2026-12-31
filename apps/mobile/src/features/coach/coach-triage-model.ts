import {
  categoryCount,
  openCount,
  splitIncidentsByAge,
  todayOpenCount,
  totalOpenCount,
  TRIAGE_TABS,
  type TriageCategoryId,
  type TriageTabId,
} from '@trainerpro/shared';

export { categoryCount, openCount, todayOpenCount, totalOpenCount, TRIAGE_TABS };
export type { TriageCategoryId, TriageTabId };

export type Triage = {
  followups?: Array<{ clientId: string; dueDate: string; id: string; name: string; note: string }>;
  adherence: Array<{ clientId: string; daysWithoutWorkout: number | null; name: string; weekAdherence: number | null }>;
  calls: Array<{ clientId: string; id: string; name: string; status: string; time: string }>;
  chat: Array<{ clientId: string; name: string; since: string }>;
  collapsed: string[];
  incidents: Array<{
    clientId: string;
    createdAt?: string;
    description?: string;
    id: string;
    name: string;
    severity: string;
  }>;
  mood: Array<{
    clientId: string;
    fields: string[];
    motivation: number | null;
    name: string;
    pain: number | null;
    recovery: number | null;
    sleep: number | null;
  }>;
  nutrition: Array<{ clientId: string; name: string }>;
  openIncidentCount?: number;
  reports: Array<{ clientId: string; id: string; name: string; weekStart: string }>;
  routines: Array<{ clientId: string; daysLeft?: number; kind: 'ending' | 'noCalendar' | 'noRoutine'; name: string }>;
  wearableSignals: Array<{ clientId: string; hrvMs: number | null; name: string; sleepMinutes: number | null }>;
};

export function splitTriageIncidents(incidents: Triage['incidents'] | undefined, now = new Date()) {
  return splitIncidentsByAge(incidents, now);
}

export function countClientsWithOpenIncidents(incidents: Array<{ clientId: string; status: string }>): number {
  return new Set(incidents.filter((item) => item.status === 'OPEN').map((item) => item.clientId)).size;
}
