import { NO_WORKOUT_DAYS, RISK_ADHERENCE } from '@trainerpro/shared';

type Translate = (key: string, options?: Record<string, unknown>) => string;

export type TriageCardAction =
  | 'assignCalendar'
  | 'assignPlan'
  | 'assignRoutine'
  | 'calendar'
  | 'close'
  | 'complete'
  | 'profile'
  | 'renewRoutine'
  | 'reply'
  | 'reviewAdherence'
  | 'reviewMood'
  | 'reviewReport'
  | 'reviewWearable'
  | 'session';

export type TriageCard = {
  action: TriageCardAction;
  age?: string;
  ageDays?: number;
  detail?: string;
  name: string;
  what: string;
};

export type TriageCardInput =
  | {
      kind: 'adherence';
      daysWithoutWorkout: null | number;
      lastSessionId: null | string;
      name: string;
      weekAdherence: null | number;
    }
  | { createdAt?: string; description?: string; kind: 'incident'; name: string; severity: string }
  | { kind: 'call'; name: string; time: string }
  | { kind: 'chat'; name: string; since: string }
  | { dueDate: string; kind: 'followup'; name: string; note: string }
  | { kind: 'routine'; name: string; routineKind: 'ending' | 'noCalendar' | 'noRoutine'; what: string }
  | { kind: 'mood' | 'nutrition' | 'report' | 'wearable'; name: string; what: string };

const KIND_ACTION = {
  mood: 'reviewMood',
  nutrition: 'assignPlan',
  report: 'reviewReport',
  wearable: 'reviewWearable',
} as const;

const ROUTINE_ACTION = {
  ending: 'renewRoutine',
  noCalendar: 'assignCalendar',
  noRoutine: 'assignRoutine',
} as const;

export function ageDays(iso: string, now = new Date()): number {
  return Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000));
}

export function ageLabel(iso: string, t: Translate, now = new Date()): string {
  const days = ageDays(iso, now);
  return days === 0 ? t('coach.triage.ageToday') : t('coach.triage.ageDays', { count: days });
}

export function ageTone(days: number): 'late' | 'muted' | 'warn' {
  if (days >= 14) return 'late';
  if (days >= 3) return 'warn';
  return 'muted';
}

export function buildTriageCard(input: TriageCardInput, t: Translate, language: string, now = new Date()): TriageCard {
  if (input.kind === 'chat') return chatCard(input, t, language, now);
  if (input.kind === 'incident') return incidentCard(input, t, now);
  if (input.kind === 'adherence') return adherenceCard(input, t);
  if (input.kind === 'followup') {
    return { action: 'complete', name: input.name, what: `${input.dueDate} · ${input.note}` };
  }
  if (input.kind === 'call') return { action: 'calendar', name: input.name, what: input.time };
  if (input.kind === 'routine') {
    return { action: ROUTINE_ACTION[input.routineKind], name: input.name, what: input.what };
  }
  return { action: KIND_ACTION[input.kind], name: input.name, what: input.what };
}

function chatCard(input: Extract<TriageCardInput, { kind: 'chat' }>, t: Translate, language: string, now: Date): TriageCard {
  const days = ageDays(input.since, now);
  return {
    action: 'reply',
    age: ageLabel(input.since, t, now),
    ageDays: days,
    name: input.name,
    what: t('coach.triage.chatUnread', { date: formatSince(input.since, language) }),
  };
}

function incidentCard(input: Extract<TriageCardInput, { kind: 'incident' }>, t: Translate, now: Date): TriageCard {
  const days = input.createdAt ? ageDays(input.createdAt, now) : undefined;
  return {
    action: 'close',
    age: input.createdAt ? ageLabel(input.createdAt, t, now) : undefined,
    ageDays: days,
    detail: input.description,
    name: input.name,
    what: t(`coach.clientFeedback.severity.${input.severity}`),
  };
}

function adherenceCard(input: Extract<TriageCardInput, { kind: 'adherence' }>, t: Translate): TriageCard {
  const parts: string[] = [];
  if (input.weekAdherence != null && input.weekAdherence < RISK_ADHERENCE) {
    parts.push(t('coach.triage.adherence', { value: Math.round(input.weekAdherence * 100) }));
  }
  if (input.daysWithoutWorkout != null && input.daysWithoutWorkout >= NO_WORKOUT_DAYS) {
    parts.push(t('coach.triage.noWorkout', { days: input.daysWithoutWorkout }));
  }
  return {
    action: input.lastSessionId ? 'session' : 'reviewAdherence',
    age: input.daysWithoutWorkout != null ? t('coach.triage.ageDays', { count: input.daysWithoutWorkout }) : undefined,
    ageDays: input.daysWithoutWorkout ?? undefined,
    name: input.name,
    what: parts.join(' · '),
  };
}

function formatSince(iso: string, language: string): string {
  return new Date(iso).toLocaleString(language, { day: 'numeric', hour: '2-digit', minute: '2-digit', month: 'short' });
}
