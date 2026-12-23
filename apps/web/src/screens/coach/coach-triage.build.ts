import { formatDate, NO_WORKOUT_DAYS, RISK_ADHERENCE, type SnoozableCategory } from '@trainerpro/shared';
import type { BadgeTone } from '@trainerpro/ui';
import type { useCompleteClientFollowup } from '../../data/hooks/useClientFollowups';
import type { SnoozeRequest } from '../../data/hooks/useCoachTriage';
import { clientPath, type ClientMode } from '../../layout/shell-routes';
import type { ShellRoute } from '../../layout/usePersistentShellRoute';
import { openTriageChat, openTriageIncident } from './coach-triage-navigation';
import { buildTriageCard, type TriageCard } from './coach-triage-card';
import { splitTriageIncidents, type Triage, type TriageCategoryId } from './coach-triage.sections';

export type Translate = (key: string, options?: Record<string, unknown>) => string;
export type TriageItem = {
  card: TriageCard;
  incidentId?: string;
  key: string;
  onAction: () => void;
  onOpen: () => void;
  sessionId?: null | string;
  snooze?: SnoozeRequest;
};
export type SectionData = { hint?: string; id: TriageCategoryId; items: TriageItem[]; title: string; tone: BadgeTone };

export function buildAllSections(input: {
  complete: ReturnType<typeof useCompleteClientFollowup>;
  data: Triage | undefined;
  go: (route: ShellRoute) => void;
  language: string;
  onClose: (id: string) => void;
  onSession: (id: string) => void;
  t: Translate;
}): SectionData[] {
  return [
    {
      id: 'followups',
      title: input.t('followups.title'),
      tone: 'warning',
      items: (input.data?.followups ?? []).map((row) => ({
        card: buildTriageCard(
          {
            dueDate: formatDate(`${row.dueDate}T12:00:00`, input.language),
            kind: 'followup',
            name: row.name,
            note: row.note,
          },
          input.t,
          input.language,
        ),
        key: row.id,
        onAction: () => input.complete.mutate({ clientId: row.clientId, id: row.id }),
        onOpen: () => openClient(row.clientId, input.go),
      })),
    },
    ...buildChatSections(input),
    overdueSection(input),
    ...buildPlanSections(input),
  ];
}

export function overdueSection(input: {
  data: Triage | undefined;
  go: (route: ShellRoute) => void;
  language: string;
  onClose: (id: string) => void;
  t: Translate;
}): SectionData {
  const overdue = splitTriageIncidents(input.data?.incidents).overdue;
  return {
    hint: input.t('coach.triage.overdueHint'),
    id: 'overdue',
    items: overdue.map((row) => ({
      card: buildTriageCard(
        {
          createdAt: row.createdAt,
          description: row.description,
          kind: 'incident',
          name: row.name,
          severity: row.severity,
        },
        input.t,
        input.language,
      ),
      incidentId: row.id,
      key: row.id,
      onAction: () => input.onClose(row.id),
      onOpen: () => openTriageIncident(row.clientId, row.id, input.go),
      snooze: { category: 'incidents', clientId: row.clientId, itemKey: row.id },
    })),
    title: input.t('coach.triage.overdue'),
    tone: 'danger',
  };
}

export function buildChatSections(input: {
  data: Triage | undefined;
  go: (route: ShellRoute) => void;
  language: string;
  onClose: (id: string) => void;
  t: Translate;
}): SectionData[] {
  return [
    {
      id: 'chat',
      items: (input.data?.chat ?? []).map((row) => ({
        card: buildTriageCard({ kind: 'chat', name: row.name, since: row.since }, input.t, input.language),
        key: row.clientId,
        onAction: () => openTriageChat(row.clientId, input.go),
        onOpen: () => openTriageChat(row.clientId, input.go),
      })),
      hint: input.t('coach.triage.chatHint'),
      title: input.t('coach.triage.chat'),
      tone: 'danger',
    },
    {
      id: 'incidents',
      items: splitTriageIncidents(input.data?.incidents).recent.map((row) => ({
        card: buildTriageCard(
          {
            createdAt: row.createdAt,
            description: row.description,
            kind: 'incident',
            name: row.name,
            severity: row.severity,
          },
          input.t,
          input.language,
        ),
        incidentId: row.id,
        key: row.id,
        onAction: () => input.onClose(row.id),
        onOpen: () => openTriageIncident(row.clientId, row.id, input.go),
        sessionId: row.sessionId,
        snooze: { category: 'incidents', clientId: row.clientId, itemKey: row.id },
      })),
      title: input.t('coach.triage.incidents'),
      tone: 'warning',
    },
    {
      id: 'calls',
      items: (input.data?.calls ?? []).map((row) => ({
        card: buildTriageCard({ kind: 'call', name: row.name, time: row.time }, input.t, input.language),
        key: row.id,
        onAction: () => input.go('coach.calendar'),
        onOpen: () => input.go('coach.calendar'),
      })),
      title: input.t('coach.triage.calls'),
      tone: 'success',
    },
  ];
}

export function buildPlanSections(input: {
  data: Triage | undefined;
  go: (route: ShellRoute) => void;
  language: string;
  onSession: (id: string) => void;
  t: Translate;
}): SectionData[] {
  return [
    profileSection(
      'mood',
      input.t('coach.triage.mood'),
      (input.data?.mood ?? []).map((row) => ({
        clientId: row.clientId,
        key: row.clientId,
        kind: 'mood' as const,
        name: row.name,
        what: moodWhat(row, input.t),
      })),
      input,
      input.t('coach.triage.moodHint'),
      'mood',
    ),
    {
      id: 'adherence',
      items: (input.data?.adherence ?? []).map((row) => ({
        card: buildTriageCard(
          {
            daysWithoutWorkout: row.daysWithoutWorkout,
            kind: 'adherence',
            lastSessionId: row.lastSessionId ?? null,
            name: row.name,
            weekAdherence: row.weekAdherence,
          },
          input.t,
          input.language,
        ),
        key: row.clientId,
        onAction: () =>
          row.lastSessionId ? input.onSession(row.lastSessionId) : openClientMode(row.clientId, 'progress', input.go),
        onOpen: () => openClient(row.clientId, input.go),
        sessionId: row.lastSessionId,
        snooze: { category: 'adherence', clientId: row.clientId, itemKey: row.clientId },
      })),
      hint: input.t('coach.triage.adherenceHint', { days: NO_WORKOUT_DAYS, percent: Math.round(RISK_ADHERENCE * 100) }),
      title: input.t('coach.triage.adherenceTitle'),
      tone: 'danger',
    },
    profileSection(
      'reports',
      input.t('coach.triage.reports'),
      (input.data?.reports ?? []).map((row) => ({
        clientId: row.clientId,
        key: row.id,
        kind: 'report' as const,
        name: row.name,
        what: formatDate(`${row.weekStart}T12:00:00`, input.language),
      })),
      input,
      undefined,
      'progress',
      'reports',
    ),
    profileSection(
      'wearables',
      input.t('coach.triage.wearables'),
      (input.data?.wearableSignals ?? []).map((row) => ({
        clientId: row.clientId,
        key: row.clientId,
        kind: 'wearable' as const,
        name: row.name,
        what: wearableWhat(row, input.t),
      })),
      input,
      undefined,
      'mood',
    ),
    routineSection(input),
    profileSection(
      'nutrition',
      input.t('coach.triage.nutrition'),
      (input.data?.nutrition ?? []).map((row) => ({
        clientId: row.clientId,
        key: row.clientId,
        kind: 'nutrition' as const,
        name: row.name,
        what: input.t('coach.triage.noNutrition'),
      })),
      input,
      input.t('coach.triage.nutritionHint'),
      'nutrition',
      'nutrition',
    ),
  ];
}

export function routineSection(input: {
  data: Triage | undefined;
  go: (route: ShellRoute) => void;
  language: string;
  t: Translate;
}): SectionData {
  return {
    hint: input.t('coach.triage.routinesHint'),
    id: 'routines',
    items: (input.data?.routines ?? []).map((row) => ({
      card: buildTriageCard(
        { kind: 'routine', name: row.name, routineKind: row.kind, what: routineWhat(row, input.t) },
        input.t,
        input.language,
      ),
      key: row.clientId,
      onAction: () => openClientMode(row.clientId, row.kind === 'noCalendar' ? 'planning' : 'training', input.go),
      onOpen: () => openClient(row.clientId, input.go),
      snooze: { category: 'routines', clientId: row.clientId, itemKey: row.clientId },
    })),
    title: input.t('coach.triage.routines'),
    tone: 'warning',
  };
}

function profileSection(
  id: TriageCategoryId,
  title: string,
  rows: Array<{
    clientId: string;
    key: string;
    kind: 'mood' | 'nutrition' | 'report' | 'wearable';
    name: string;
    what: string;
  }>,
  input: { go: (route: ShellRoute) => void; language: string; t: Translate },
  hint?: string,
  mode: ClientMode = 'mood',
  snoozeCategory?: SnoozableCategory,
): SectionData {
  return {
    hint,
    id,
    items: rows.map((row) => ({
      card: buildTriageCard({ kind: row.kind, name: row.name, what: row.what }, input.t, input.language),
      key: row.key,
      onAction: () => openClientMode(row.clientId, mode, input.go),
      onOpen: () => openClient(row.clientId, input.go),
      snooze: snoozeCategory ? { category: snoozeCategory, clientId: row.clientId, itemKey: row.key } : undefined,
    })),
    title,
    tone: id === 'reports' ? 'primary' : 'warning',
  };
}

export function routineWhat(row: Triage['routines'][number], t: Translate): string {
  if (row.kind === 'noRoutine') return t('coach.triage.noRoutine');
  if (row.kind === 'noCalendar') return t('coach.triage.noCalendar');
  return t('coach.triage.daysLeft', { count: row.daysLeft ?? 0 });
}

export function moodWhat(row: Triage['mood'][number], t: Translate): string {
  const values: Record<string, number | null> = {
    motivation: row.motivation,
    pain: row.pain,
    recovery: row.recovery,
    sleep: row.sleep,
  };
  return row.fields.map((field) => `${t(`coach.triage.field.${field}`)} ${values[field] ?? '-'}/5`).join(' · ');
}

export function wearableWhat(row: { hrvMs: number | null; sleepMinutes: number | null }, t: Translate): string {
  const parts: string[] = [];
  if (row.sleepMinutes !== null) {
    const hours = new Intl.NumberFormat('es', { maximumFractionDigits: 1 }).format(row.sleepMinutes / 60);
    parts.push(t('coach.triage.sleep', { hours }));
  }
  if (row.hrvMs !== null) parts.push(t('coach.triage.hrv', { value: Math.round(row.hrvMs) }));
  return parts.join(' · ');
}

export function openClient(clientId: string, onRouteChange: (route: ShellRoute) => void): void {
  window.history.pushState({}, '', clientPath(clientId, null));
  onRouteChange('coach.clients');
}

export function openClientMode(clientId: string, mode: ClientMode, onRouteChange: (route: ShellRoute) => void): void {
  window.history.pushState({}, '', clientPath(clientId, mode));
  onRouteChange('coach.clients');
}
