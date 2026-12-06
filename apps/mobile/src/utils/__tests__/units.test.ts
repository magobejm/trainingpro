import {
  displayDistanceToKm,
  displayDistanceToMeters,
  displayWeightToKg,
  distanceUnitLabel,
  formatDistanceKm,
  formatDistanceMeters,
  formatPace,
  formatSpeed,
  formatWeight,
  formatWeightValue,
  isDistanceUnit,
  isMetricUnits,
  isWeightUnit,
  kgToDisplayWeight,
  kmToDisplayDistance,
  LB_PER_KG,
  M_PER_MI,
  METRIC_UNITS,
  metersToDisplayDistance,
  MI_PER_KM,
  paceSecondsPerKmToDisplay,
  paceUnitLabel,
  roundTo,
  speedKmhToDisplay,
  speedUnitLabel,
  weightUnitLabel,
} from '../units';

describe('units constants & guards', () => {
  it('exports standard conversion factors and type guards', () => {
    expect(LB_PER_KG).toBeCloseTo(2.2046226218, 10);
    expect(MI_PER_KM).toBeCloseTo(0.6213711922, 10);
    expect(M_PER_MI).toBe(1609.344);
    expect(isWeightUnit('kg')).toBe(true);
    expect(isWeightUnit('lb')).toBe(true);
    expect(isWeightUnit('st')).toBe(false);
    expect(isDistanceUnit('km')).toBe(true);
    expect(isDistanceUnit('mi')).toBe(true);
    expect(isDistanceUnit('yd')).toBe(false);
    expect(isMetricUnits(METRIC_UNITS)).toBe(true);
    expect(isMetricUnits({ distanceUnit: 'km', weightUnit: 'lb' })).toBe(false);
    expect(isMetricUnits({ distanceUnit: 'mi', weightUnit: 'kg' })).toBe(false);
  });
});

describe('zero-loss metric passthrough', () => {
  it('returns weight and distance numbers untouched in metric mode', () => {
    const weirdKg = 62.537891;
    expect(kgToDisplayWeight(weirdKg, 'kg')).toBe(weirdKg);
    expect(displayWeightToKg(weirdKg, 'kg')).toBe(weirdKg);
    expect(kgToDisplayWeight(0, 'kg')).toBe(0);
    expect(displayWeightToKg(0, 'kg')).toBe(0);

    const weirdKm = 1.234567;
    expect(kmToDisplayDistance(weirdKm, 'km')).toBe(weirdKm);
    expect(displayDistanceToKm(weirdKm, 'km')).toBe(weirdKm);
    expect(metersToDisplayDistance(1250, 'km')).toBe(1.25);
    expect(displayDistanceToMeters(1.25, 'km')).toBe(1250);

    expect(paceSecondsPerKmToDisplay(285.4, 'km')).toBe(285.4);
    expect(speedKmhToDisplay(12.345, 'km')).toBe(12.345);
  });
});

describe('weight conversions (kg <-> lb)', () => {
  it('converts kg to lb and back to kg losslessly for DB 2-decimal precision', () => {
    expect(kgToDisplayWeight(100, 'lb')).toBe(220.46);
    expect(displayWeightToKg(220.46, 'lb')).toBe(100);

    for (const kg of [0, 2.5, 20, 60, 62.5, 72.45, 100, 185.25, 400]) {
      const lb = kgToDisplayWeight(kg, 'lb');
      expect(lb).not.toBeNull();
      expect(displayWeightToKg(lb, 'lb')).toBe(kg);
    }
  });

  it('formats weights and labels cleanly', () => {
    expect(weightUnitLabel('kg')).toBe('kg');
    expect(weightUnitLabel('lb')).toBe('lb');
    expect(formatWeight(60, 'kg')).toBe('60 kg');
    expect(formatWeight(62.5, 'kg')).toBe('62.5 kg');
    expect(formatWeight(60, 'lb')).toBe('132.3 lb');
    expect(formatWeight(60, 'lb', { separator: ',' })).toBe('132,3 lb');
    expect(formatWeightValue(100, 'lb')).toBe('220.5');
    expect(formatWeight(null, 'lb')).toBe('—');
    expect(formatWeight(undefined, 'kg', { fallback: '–' })).toBe('–');
  });
});

describe('distance conversions (km / m <-> mi)', () => {
  it('converts meters to mi and back to integer meters losslessly', () => {
    expect(metersToDisplayDistance(1609.344, 'mi')).toBe(1);
    expect(displayDistanceToMeters(1, 'mi')).toBe(1609);

    for (const meters of [0, 200, 400, 1000, 1250, 5000, 10000, 21097, 42195]) {
      const mi = metersToDisplayDistance(meters, 'mi');
      expect(mi).not.toBeNull();
      expect(displayDistanceToMeters(mi, 'mi')).toBe(meters);
    }
  });

  it('converts km <-> mi and formats distances cleanly', () => {
    expect(distanceUnitLabel('km')).toBe('km');
    expect(distanceUnitLabel('mi')).toBe('mi');
    expect(kmToDisplayDistance(10, 'mi')).toBe(6.2137);
    expect(displayDistanceToKm(1, 'mi')).toBeCloseTo(1.609344, 6);
    expect(formatDistanceMeters(5000, 'km')).toBe('5 km');
    expect(formatDistanceMeters(5000, 'mi')).toBe('3.11 mi');
    expect(formatDistanceKm(10, 'mi')).toBe('6.21 mi');
    expect(formatDistanceMeters(null, 'mi')).toBe('—');
  });
});

describe('pace & speed conversions', () => {
  it('formats pace and speed in metric and imperial', () => {
    expect(paceUnitLabel('km')).toBe('min/km');
    expect(paceUnitLabel('mi')).toBe('min/mi');
    expect(speedUnitLabel('km')).toBe('km/h');
    expect(speedUnitLabel('mi')).toBe('mph');

    expect(formatPace(300, 'km')).toBe('5:00 min/km');
    expect(formatPace(300, 'mi')).toBe('8:03 min/mi');
    expect(formatPace(0, 'km')).toBe('—');
    expect(formatPace(-10, 'mi')).toBe('—');

    expect(formatSpeed(10, 'km')).toBe('10 km/h');
    expect(formatSpeed(10, 'mi')).toBe('6.2 mph');
    expect(formatSpeed(null, 'mi')).toBe('—');
  });
});

describe('edge cases (null, NaN, Infinity, zero, negative)', () => {
  it('handles non-finite values safely without throwing', () => {
    for (const bad of [null, undefined, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(kgToDisplayWeight(bad, 'lb')).toBeNull();
      expect(displayWeightToKg(bad, 'lb')).toBeNull();
      expect(metersToDisplayDistance(bad, 'mi')).toBeNull();
      expect(displayDistanceToMeters(bad, 'mi')).toBeNull();
      expect(kmToDisplayDistance(bad, 'mi')).toBeNull();
      expect(displayDistanceToKm(bad, 'mi')).toBeNull();
      expect(formatWeight(bad, 'lb')).toBe('—');
      expect(formatDistanceMeters(bad, 'mi')).toBe('—');
      expect(formatPace(bad, 'mi')).toBe('—');
      expect(formatSpeed(bad, 'mi')).toBe('—');
    }
  });

  it('handles zero and negative numbers without -0', () => {
    expect(Object.is(roundTo(-0.0001, 2), 0)).toBe(true);
    expect(Object.is(displayDistanceToMeters(-0, 'mi'), 0)).toBe(true);
    expect(kgToDisplayWeight(-10, 'lb')).toBe(-22.05);
    expect(displayWeightToKg(-22.05, 'lb')).toBe(-10);
    expect(metersToDisplayDistance(-1000, 'mi')).toBe(-0.6214);
  });
});
