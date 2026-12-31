import {
  pickProfileSession,
  profileChatWhen,
  profileMenuFeatures,
  profileRoutineLabel,
  profileSessionSubtitle,
} from '../coach-client-profile';

describe('coach client profile', () => {
  it('formats a pending chat time with the shared 24-hour formatter', () => {
    const iso = '2026-12-14T16:39:00.000Z';
    const date = new Date(iso);
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    expect(profileChatWhen(iso, 'es-ES')).toBe(`${date.getDate()} dic, ${hour}:${minute}`);
  });

  it('keeps the assigned routine name and reports when none is assigned', () => {
    expect(profileRoutineLabel('Fuerza 3 días')).toBe('Fuerza 3 días');
    expect(profileRoutineLabel(undefined)).toBeNull();
    expect(profileRoutineLabel('  ')).toBeNull();
  });

  it('shows the same readable plan name the client sees', () => {
    expect(profileRoutineLabel('rutina_1')).toBe('Rutina 1');
  });

  it('keeps routine history in the lower menu and does not repeat the active routine row', () => {
    const features = profileMenuFeatures();
    expect(features).not.toContain('clientRoutine');
    expect(features).toContain('routineHistory');
    expect(features.filter((feature) => feature === 'routineHistory')).toHaveLength(1);
  });

  it('prefers today calendar workout with a session over the last recorded session', () => {
    expect(
      pickProfileSession({
        clientId: 'c5',
        lastSessions: [{ sessionDate: '2026-12-18', sessionId: 'old' }],
        today: '2026-12-21',
        todayEvents: [
          {
            clientId: 'c5',
            date: '2026-12-21',
            planDayTitle: 'Tren superior',
            sessionId: 'today-session',
            title: null,
            type: 'workout',
          },
        ],
      }),
    ).toEqual({
      date: '2026-12-21',
      kind: 'today',
      sessionId: 'today-session',
      title: 'Tren superior',
    });
  });

  it('falls back to the last recorded session when today has no calendar workout', () => {
    expect(
      pickProfileSession({
        clientId: 'c5',
        lastSessions: [{ sessionDate: '2026-12-18T00:00:00.000Z', sessionId: 'last-session' }],
        today: '2026-12-21',
        todayEvents: [{ clientId: 'other', date: '2026-12-21', title: 'Otro', type: 'workout' }],
      }),
    ).toEqual({
      date: '2026-12-18',
      kind: 'last',
      sessionId: 'last-session',
      title: '',
    });
  });

  it('shows the last session date in Spanish on the profile row', () => {
    const subtitle = profileSessionSubtitle(
      { date: '2026-12-18', kind: 'last', sessionId: 'last-session', title: '' },
      (key: 'noSession') => key,
      'es-ES',
    );
    expect(subtitle).not.toBe('2026-12-18');
    expect(subtitle).not.toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(subtitle).toContain('18');
    expect(subtitle.toLowerCase()).toContain('dic');
  });

  it('returns none when there is no today workout and no recorded session', () => {
    expect(
      pickProfileSession({
        clientId: 'c5',
        lastSessions: [],
        today: '2026-12-21',
        todayEvents: [],
      }),
    ).toEqual({ kind: 'none' });
  });
});
