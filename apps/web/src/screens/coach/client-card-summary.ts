import type { ClientView } from '../../data/hooks/useClientsQuery';

type Translate = (key: string, options?: Record<string, number | string>) => string;

export function clientLastSessionLabel(client: Pick<ClientView, 'lastActivityAt'>, t: Translate, language: string): string {
  if (!client.lastActivityAt) return t('coach.clients.status.reason.inactiveNever');
  const date = new Date(client.lastActivityAt).toLocaleDateString(language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return t('coach.clients.card.lastSession', { date });
}

export function clientCardStatus(client: Pick<ClientView, 'lastActivityAt' | 'status'>): ClientView['status'] {
  if (!client.status || client.lastActivityAt) return client.status;
  const reasons = client.status.reasons.filter((reason) => !(reason.code === 'inactive' && reason.days === undefined));
  if (reasons.length === client.status.reasons.length) return client.status;
  if (reasons.length === 0) return { level: 'none', reasons: [] };
  return { ...client.status, reasons };
}

export function clientNextActionLabel(client: Pick<ClientView, 'status' | 'trainingPlanId'>, t: Translate): string {
  const codes = new Set((client.status?.reasons ?? []).map((reason) => reason.code));
  if (codes.has('incident_severe') || codes.has('incident_open')) return t('coach.clients.card.next.reviewIncident');
  if (!client.trainingPlanId) return t('coach.clients.card.next.assignPlan');
  if (codes.has('adherence_low')) return t('coach.clients.card.next.reviewAdherence');
  if (codes.has('mood_low')) return t('coach.clients.card.next.reviewMood');
  if (codes.has('inactive')) return t('coach.clients.card.next.reviewSession');
  return t('coach.clients.card.next.followPlan');
}
