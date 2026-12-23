import {
  formatClientDecimal,
  formatClientMeasureHistory,
  formatClientProgressRange,
  formatClientProgressTitle,
} from '../client-display-format';

describe('client display format', () => {
  it('uses the measurement date and a Spanish decimal comma', () => {
    const line = formatClientMeasureHistory(
      {
        createdAt: '2026-10-27T10:00:00.000Z',
        measuredAt: '2026-10-20',
        weightKg: 68.5,
      },
      'Peso',
      'kg',
    );
    expect(line.when.toLowerCase()).toContain('oct');
    expect(line.when).toContain('20');
    expect(line.when).not.toContain('27');
    expect(line.values).toContain('68,5 kg');
    expect(line.values).not.toContain('68.5');
  });

  it('formats profile weight with a Spanish decimal comma', () => {
    expect(formatClientDecimal(68.5, 'es-ES')).toBe('68,5');
    expect(formatClientDecimal(68.5, 'es-ES')).not.toContain('68.5');
  });

  it('humanizes routine names and formats progress ranges', () => {
    expect(formatClientProgressTitle('rutina_1')).toBe('Rutina 1');
    const range = formatClientProgressRange('2025-12-24', '2026-12-23');
    expect(range).not.toContain('2025-12-24');
    expect(range).not.toContain('2026-12-23');
    expect(range.toLowerCase()).toContain('dic');
  });
});
