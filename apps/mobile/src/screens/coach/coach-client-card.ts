import type { ClientStatus, ClientView } from '@trainerpro/shared';
import type { CoachCopyKey } from './coach-copy';

type Copy = (key: CoachCopyKey, values?: Record<string, number | string>) => string;

const REASON_KEY: Record<ClientStatus['reasons'][number]['code'], CoachCopyKey> = {
  adherence_low: 'reasonAdherence',
  inactive: 'reasonInactive',
  incident_open: 'reasonIncident',
  incident_severe: 'reasonIncidentSevere',
  mood_low: 'reasonMood',
};

export function clientStatusDetail(client: Pick<ClientView, 'status'>, c: Copy): string | undefined {
  const reasons = client.status?.reasons ?? [];
  if (!reasons.length || client.status?.level === 'none') return undefined;
  return reasons
    .map((reason) =>
      reason.code === 'inactive' && reason.days === undefined
        ? c('reasonInactiveNever')
        : c(REASON_KEY[reason.code], {
            days: reason.days ?? 0,
            mood: reason.mood ?? 0,
            percent: reason.adherencePercent ?? 0,
          }),
    )
    .join(' · ');
}

/** Distinguishes people who share a display name without showing the full email. */
export function clientNameHint(client: ClientView, peers: ClientView[]): string | undefined {
  const name = displayName(client);
  const shared = peers.filter((peer) => displayName(peer) === name);
  if (shared.length < 2) return undefined;
  const local = client.email.split('@')[0] ?? '';
  return local.length > 18 ? local.slice(0, 16) + '…' : local;
}

function displayName(client: Pick<ClientView, 'firstName' | 'lastName'>): string {
  return [client.firstName, client.lastName].join(' ').trim();
}
