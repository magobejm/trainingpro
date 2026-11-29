import { describe, expect, it } from 'vitest';
import { prioritizeIncident, reviveIncidentSelection } from './incident-selection';

describe('incident selected from Today', () => {
  it('restores older selections without a focused incident', () => {
    expect(reviveIncidentSelection({ clientId: 'ana', fromProfile: true }, { clientId: '', fromProfile: false })).toEqual({
      clientId: 'ana',
      fromProfile: true,
      incidentId: '',
    });
  });

  it('preserves the incident and its owner', () => {
    expect(
      reviveIncidentSelection(
        { clientId: 'ana', fromProfile: false, incidentId: 'pain' },
        { clientId: '', fromProfile: false },
      ).incidentId,
    ).toBe('pain');
  });

  it('brings the focused incident first without changing the query cache', () => {
    const rows = [{ id: 'a' }, { id: 'pain' }, { id: 'b' }];
    expect(prioritizeIncident(rows, 'pain').map((row) => row.id)).toEqual(['pain', 'a', 'b']);
    expect(rows.map((row) => row.id)).toEqual(['a', 'pain', 'b']);
    expect(prioritizeIncident(rows, 'gone')).toEqual(rows);
    expect(prioritizeIncident(rows, '')).toEqual(rows);
  });
});
