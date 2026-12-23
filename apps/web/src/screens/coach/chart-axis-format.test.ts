import { describe, expect, it } from 'vitest';
import { formatChartAxisValue } from './chart-axis-format';

describe('formatChartAxisValue', () => {
  it('uses a Spanish decimal comma on chart ticks', () => {
    expect(formatChartAxisValue(76.5, 'es-ES')).toBe('76,5');
    expect(formatChartAxisValue(16.2, 'es-ES')).toBe('16,2');
    expect(formatChartAxisValue(100, 'es-ES')).toBe('100');
  });

  it('keeps a dot for English locales', () => {
    expect(formatChartAxisValue(76.5, 'en')).toBe('76.5');
  });
});
