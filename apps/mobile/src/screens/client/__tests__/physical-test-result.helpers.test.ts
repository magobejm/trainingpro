import { buildPhysicalTestInput, initialPhysicalTestValues } from '../physical-test-result.helpers';

describe('physical-test-result.helpers', () => {
  it('prefills weight in kg untouched and converts to lb when lb is active', () => {
    const client = { birthDate: '1996-01-15', weightKg: 75 };
    const now = new Date('2026-06-01T12:00:00Z');
    expect(initialPhysicalTestValues(client, 'kg', now)).toEqual({ age: '30', weight: '75' });
    expect(initialPhysicalTestValues(client, 'lb', now)).toEqual({ age: '30', weight: '165.35' });
  });

  it('converts weight input back to kg when lb is active and keeps distance metric', () => {
    const extra = { age: 30, eyesClosed: false, gender: 'M' as const, level: 'Recreacional' as const };
    const rockportFields = ['gender', 'age', 'weight', 'timeMin', 'timeSec', 'hr'] as const;
    const metricOut = buildPhysicalTestInput(
      [...rockportFields],
      { hr: '132', timeMin: '14', timeSec: '30', weight: '75.5' },
      extra,
      'kg',
    );
    expect(metricOut.weight).toBe(75.5);

    const imperialOut = buildPhysicalTestInput(
      [...rockportFields],
      { hr: '132', timeMin: '14', timeSec: '30', weight: '165,35' },
      extra,
      'lb',
    );
    expect(imperialOut.weight).toBe(75);

    // Distance tests stay metric (protocol-specific cm/m)
    const cooperOut = buildPhysicalTestInput(['gender', 'age', 'distance'], { distance: '2400' }, extra, 'lb');
    expect(cooperOut.distance).toBe(2400);
  });
});
