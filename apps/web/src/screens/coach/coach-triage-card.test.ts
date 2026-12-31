import { describe, expect, it } from 'vitest';
import { ageDays, ageTone, buildTriageCard } from './coach-triage-card';

const t = (key: string, options?: Record<string, unknown>) => {
  if (!options) return key;
  return `${key}:${Object.values(options).join(',')}`;
};

describe('buildTriageCard', () => {
  const now = new Date('2026-12-21T12:00:00Z');

  it('keeps the full client name and a reply action on an unread chat', () => {
    const card = buildTriageCard(
      {
        kind: 'chat',
        name: 'QA Segundo ya iniciado',
        since: '2026-12-15T08:00:00.000Z',
      },
      t,
      'es',
      now,
    );
    expect(card.name).toBe('QA Segundo ya iniciado');
    expect(card.what).toContain('coach.triage.chatUnread');
    expect(card.age).toBe('coach.triage.ageDays:6');
    expect(card.action).toBe('reply');
  });

  it('shows the incident reason, age and a close action', () => {
    const card = buildTriageCard(
      {
        createdAt: '2026-10-26T08:00:00.000Z',
        description: 'Me ha dolido la rodilla derecha al bajar en la sentadilla.',
        kind: 'incident',
        name: 'QA Segundo ya iniciado',
        severity: 'HIGH',
      },
      t,
      'es',
      now,
    );
    expect(card.name).toBe('QA Segundo ya iniciado');
    expect(card.what).toBe('coach.clientFeedback.severity.HIGH');
    expect(card.detail).toBe('Me ha dolido la rodilla derecha al bajar en la sentadilla.');
    expect(card.age).toBe('coach.triage.ageDays:56');
    expect(card.action).toBe('close');
  });

  it('opens the last session from an adherence card when that session exists', () => {
    const card = buildTriageCard(
      {
        daysWithoutWorkout: 76,
        kind: 'adherence',
        lastSessionId: 'session-1',
        name: 'Recorrido TP05',
        weekAdherence: 0.2,
      },
      t,
      'es',
      now,
    );
    expect(card.what).toContain('coach.triage.noWorkout:76');
    expect(card.age).toBe('coach.triage.ageDays:76');
    expect(card.action).toBe('session');
  });

  it('falls back to the client file when adherence has no session to open', () => {
    const card = buildTriageCard(
      {
        daysWithoutWorkout: null,
        kind: 'adherence',
        lastSessionId: null,
        name: 'Cliente Uno',
        weekAdherence: 0.1,
      },
      t,
      'es',
      now,
    );
    expect(card.action).toBe('reviewAdherence');
  });
});

describe('ageDays and ageTone', () => {
  const now = new Date('2026-12-21T12:00:00Z');

  it('counts whole days so a 6-day chat and a 56-day incident stay distinct', () => {
    expect(ageDays('2026-12-15T08:00:00.000Z', now)).toBe(6);
    expect(ageDays('2026-10-26T08:00:00.000Z', now)).toBe(56);
  });

  it('marks recent, waiting and stale ages differently', () => {
    expect(ageTone(0)).toBe('muted');
    expect(ageTone(6)).toBe('warn');
    expect(ageTone(56)).toBe('late');
  });
});
