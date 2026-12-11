import { describe, expect, it } from 'vitest';
import { ageLabel } from './CoachTriageScreen';

const t = (key: string, options?: Record<string, unknown>) => (options ? `${key}:${String(options.count)}` : key);

describe('ageLabel', () => {
  const now = new Date('2026-12-10T12:00:00Z');
  it('says today for fresh items', () => {
    expect(ageLabel('2026-12-10T08:00:00Z', t, now)).toBe('coach.triage.ageToday');
  });
  it('counts whole days otherwise', () => {
    expect(ageLabel('2026-12-05T08:00:00Z', t, now)).toBe('coach.triage.ageDays:5');
  });
});
