import {
  computeBmi,
  formatDelta,
  groupPhotosByPose,
  parseDecimalInput,
  readMeasurementForm,
  weightBoundsForUnit,
} from '../client-measures.helpers';
import type { ClientProgressPhoto } from '../../../data/hooks/useClientMeQuery';

function photo(id: string, pose?: ClientProgressPhoto['pose']): ClientProgressPhoto {
  return {
    archived: false,
    clientId: 'c1',
    createdAt: '2026-10-24T00:00:00.000Z',
    id,
    imageUrl: id,
    pose,
    updatedAt: '2026-10-24T00:00:00.000Z',
  };
}

it('groups progress photos by pose and keeps unlabeled ones apart', () => {
  const groups = groupPhotosByPose([photo('a', 'front'), photo('b', 'side'), photo('c'), photo('d', 'back')]);
  expect(groups.front.map((item) => item.id)).toEqual(['a']);
  expect(groups.side.map((item) => item.id)).toEqual(['b']);
  expect(groups.back.map((item) => item.id)).toEqual(['d']);
  expect(groups.other.map((item) => item.id)).toEqual(['c']);
});

it('accepts a comma decimal and rejects text', () => {
  expect(parseDecimalInput('72,5')).toBe(72.5);
  expect(parseDecimalInput('')).toBeUndefined();
  expect(parseDecimalInput('abc')).toBeUndefined();
});

it('reads a valid form and rejects an out of range value', () => {
  const empty = { heightCm: '', hipCm: '', waistCm: '', weightKg: '' };
  expect(readMeasurementForm({ ...empty, weightKg: '72,5' })).toEqual({ body: { weightKg: 72.5 } });
  expect(readMeasurementForm(empty)).toEqual({ error: 'empty' });
  expect(readMeasurementForm({ ...empty, waistCm: '10' })).toEqual({ error: 'invalid' });
});

it('formats the difference against the previous value', () => {
  expect(formatDelta(72.5, 72.1)).toBe('+0.4');
  expect(formatDelta(80, 81)).toBe('-1');
  expect(formatDelta(80, null)).toBeNull();
});

it('converts pound weight inputs to kg and validates converted API limits', () => {
  const empty = { heightCm: '', hipCm: '', waistCm: '', weightKg: '' };
  expect(weightBoundsForUnit('kg')).toEqual([20, 400]);
  expect(weightBoundsForUnit('lb')).toEqual([44.1, 881.8]);
  expect(readMeasurementForm({ ...empty, weightKg: '220.46' }, 'lb')).toEqual({ body: { weightKg: 100 } });
  expect(readMeasurementForm({ ...empty, weightKg: '44.1' }, 'lb')).toEqual({ body: { weightKg: 20 } });
  expect(readMeasurementForm({ ...empty, weightKg: '44' }, 'lb')).toEqual({ error: 'invalid' });
  expect(readMeasurementForm({ ...empty, weightKg: '882' }, 'lb')).toEqual({ error: 'invalid' });
});

it('keeps computeBmi strictly metric (kg and cm)', () => {
  expect(computeBmi(180, 81)).toBe(25);
  expect(computeBmi(175, 70)).toBe(22.9);
  expect(computeBmi(null, 70)).toBeNull();
});
