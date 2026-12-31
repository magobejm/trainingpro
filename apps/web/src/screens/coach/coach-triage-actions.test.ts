import { describe, expect, it } from 'vitest';
import { buildTriageCard } from './coach-triage-card';
import { splitTriageIncidents } from './coach-triage.sections';

const t = (key: string) => key;
const now = new Date('2026-12-22T12:00:00.000Z');

describe('today actions', () => {
  it('gives each routine gap its own action', () => {
    expect(buildTriageCard({ kind: 'routine', name: 'Ana', routineKind: 'noRoutine', what: 'x' }, t, 'es').action).toBe(
      'assignRoutine',
    );
    expect(buildTriageCard({ kind: 'routine', name: 'Ana', routineKind: 'noCalendar', what: 'x' }, t, 'es').action).toBe(
      'assignCalendar',
    );
    expect(buildTriageCard({ kind: 'routine', name: 'Ana', routineKind: 'ending', what: 'x' }, t, 'es').action).toBe(
      'renewRoutine',
    );
  });

  it('replaces the generic file action on nutrition, mood, reports and wearables', () => {
    expect(buildTriageCard({ kind: 'nutrition', name: 'Ana', what: 'x' }, t, 'es').action).toBe('assignPlan');
    expect(buildTriageCard({ kind: 'mood', name: 'Ana', what: 'x' }, t, 'es').action).toBe('reviewMood');
    expect(buildTriageCard({ kind: 'report', name: 'Ana', what: 'x' }, t, 'es').action).toBe('reviewReport');
    expect(buildTriageCard({ kind: 'wearable', name: 'Ana', what: 'x' }, t, 'es').action).toBe('reviewWearable');
  });

  it('asks to review adherence when there is no session to open', () => {
    const card = buildTriageCard(
      { daysWithoutWorkout: 5, kind: 'adherence', lastSessionId: null, name: 'Ana', weekAdherence: 0.2 },
      t,
      'es',
    );
    expect(card.action).toBe('reviewAdherence');
  });

  it('moves a 56-day incident out of the today queue', () => {
    const split = splitTriageIncidents(
      [
        { clientId: 'a', id: 'old', name: 'Ana', severity: 'HIGH', createdAt: '2026-10-27T12:00:00.000Z' },
        { clientId: 'b', id: 'new', name: 'Leo', severity: 'LOW', createdAt: '2026-12-20T12:00:00.000Z' },
      ],
      now,
    );
    expect(split.recent.map((row) => row.id)).toEqual(['new']);
    expect(split.overdue.map((row) => row.id)).toEqual(['old']);
  });
});
