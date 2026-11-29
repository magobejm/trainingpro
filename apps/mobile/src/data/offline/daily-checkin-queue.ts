import {
  canSubmitMorningCheckin,
  migrateDailyCheckin,
  type MorningCheckinScores,
} from '../../screens/client/daily-checkin.utils';

export type PendingCheckin = { userId: string; date: string; scores: MorningCheckinScores };
export type PendingCheckins = Record<string, PendingCheckin>;

export function checkinQueueKey(userId: string, date: string): string {
  return JSON.stringify([userId, date]);
}

export function migrateDailyCheckinQueue(persisted: unknown) {
  const { entries } = migrateDailyCheckin(persisted);
  const pending: PendingCheckins = {};
  for (const [userId, entry] of Object.entries(entries)) {
    if (!entry?.scores || !canSubmitMorningCheckin(entry.scores) || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) continue;
    pending[checkinQueueKey(userId, entry.date)] = { userId, date: entry.date, scores: entry.scores };
  }
  return { entries, pending };
}
