import { describe, expect, it } from 'vitest';
import { displayValue } from './ClientSeriesValue';

describe('displayValue for a performed set', () => {
  it('shows duration as a clock, the range as text and the heart rate band', () => {
    expect(displayValue({ durationSeconds: 80 }, 'durationSeconds')).toBe('1 min 20 s');
    expect(displayValue({ rom: 'Completo' }, 'rom')).toBe('Completo');
    expect(displayValue({ heartRate: 130, heartRateMax: 150 }, 'heartRate')).toBe('130-150');
    expect(displayValue({ distanceMeters: 2000 }, 'distanceMeters')).toBe('2');
  });
});
