import { describe, expect, it } from 'vitest';
import { notificationEventTarget } from './notification-event-target';

describe('notificationEventTarget', () => {
  it('opens the client profile after a completed session', () => {
    expect(
      notificationEventTarget({
        clientId: 'client-1',
        incidentId: null,
        sessionId: 'sess-1',
        topic: 'SESSION_COMPLETED',
      }),
    ).toEqual({ clientId: 'client-1', kind: 'profile' });
  });

  it('opens the incident board for a critical incident', () => {
    expect(
      notificationEventTarget({
        clientId: 'client-1',
        incidentId: 'inc-1',
        sessionId: null,
        topic: 'INCIDENT_CRITICAL',
      }),
    ).toEqual({ clientId: 'client-1', incidentId: 'inc-1', kind: 'incident' });
  });

  it('opens chat for inactivity and low adherence', () => {
    expect(
      notificationEventTarget({
        clientId: 'client-1',
        incidentId: null,
        sessionId: null,
        topic: 'CLIENT_INACTIVE_3D',
      }),
    ).toEqual({ clientId: 'client-1', kind: 'chat' });
    expect(
      notificationEventTarget({
        clientId: 'client-1',
        incidentId: null,
        sessionId: null,
        topic: 'ADHERENCE_LOW_WEEKLY',
      }),
    ).toEqual({ clientId: 'client-1', kind: 'chat' });
  });
});
