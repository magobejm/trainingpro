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
import type { DueClientFollowup } from '@trainerpro/shared';

export { categoryCount, openCount, todayOpenCount, totalOpenCount, TRIAGE_TABS };
export type { TriageCategoryId, TriageTabId };

export type TriageIncident = {
  clientId: string;
  createdAt?: string;
  description?: string;
  id: string;
  name: string;
  sessionId?: null | string;
  severity: string;
};

export type Triage = {
  followups?: DueClientFollowup[];
  adherence: Array<{
    clientId: string;
    daysWithoutWorkout: null | number;
    lastSessionId?: null | string;
    name: string;
    weekAdherence: null | number;
  }>;
  calls: Array<{ clientId: string; id: string; name: string; status: string; time: string }>;
  chat: Array<{ clientId: string; name: string; since: string }>;
  collapsed: string[];
  incidents: TriageIncident[];
  mood: Array<{
    clientId: string;
    fields: string[];
    motivation: number;
    name: string;
    pain: null | number;
    recovery: number;
    sleep: number;
  }>;
  nutrition: Array<{ clientId: string; name: string }>;
  /** Incidencias abiertas, incluidas las aplazadas en Hoy. */
  openIncidentCount?: number;
  reports: Array<{ clientId: string; id: string; name: string; weekStart: string }>;
  routines: Array<{ clientId: string; daysLeft?: number; kind: 'ending' | 'noCalendar' | 'noRoutine'; name: string }>;
  wearableSignals: Array<{ clientId: string; hrvMs: null | number; name: string; sleepMinutes: null | number }>;
};

export function splitTriageIncidents(incidents: TriageIncident[] | undefined, now = new Date()) {
  return splitIncidentsByAge(incidents, now);
}
