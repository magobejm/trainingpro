import { triageIncidentView } from '../../src/modules/coach-home/triage-incident-view';

describe('triageIncidentView', () => {
  it('includes the incident description so the coach home can show the reason', () => {
    expect(
      triageIncidentView(
        {
          clientId: 'c1',
          createdAt: new Date('2026-10-27T10:00:00.000Z'),
          description: 'Me duele la rodilla al bajar',
          id: 'inc-1',
          sessionId: 'session-9',
          severity: 'MEDIUM',
        },
        'Cliente Uno',
      ),
    ).toEqual({
      clientId: 'c1',
      createdAt: '2026-10-27T10:00:00.000Z',
      description: 'Me duele la rodilla al bajar',
      id: 'inc-1',
      name: 'Cliente Uno',
      sessionId: 'session-9',
      severity: 'MEDIUM',
    });
  });
});
