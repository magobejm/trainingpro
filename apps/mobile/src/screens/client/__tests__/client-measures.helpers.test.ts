import {
  computeBmi,
  filterActivePhotos,
  formatDelta,
  formatMetric,
  groupPhotosByPose,
  isPlaceholderProgressPhoto,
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
  expect(formatDelta(72.5, 72.1)).toBe('+0,4');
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

it('formats metric values with a comma decimal', () => {
  expect(formatMetric(68.5, 'kg')).toBe('68,5 kg');
});

it('keeps computeBmi strictly metric (kg and cm)', () => {
  expect(computeBmi(180, 81)).toBe(25);
  expect(computeBmi(175, 70)).toBe(22.9);
  expect(computeBmi(null, 70)).toBeNull();
});

it('filters out placeholder/demo progress photos while keeping real uploads (#289)', () => {
  const sample = {
    ...photo('sample'),
    imagePath: 'clients/progress/f2c6a7ac/sample-1.png',
    imageUrl: 'https://storage.example.com/sign/sample-1.png?token=abc',
  };
  const avatar = {
    ...photo('avatar'),
    imageUrl: 'https://api.example.com/assets/avatars/pixar-1.png',
  };
  const demo = {
    ...photo('demo'),
    imageUrl: 'https://api.example.com/uploads/demo/compare-2026-07-15.jpg?v=1',
  };
  const real = {
    ...photo('real', 'front'),
    imagePath: 'clients/progress/c1/1772818277265-front.jpg',
    imageUrl: 'https://storage.example.com/sign/1772818277265-front.jpg?token=xyz',
  };

  expect(isPlaceholderProgressPhoto(sample)).toBe(true);
  expect(isPlaceholderProgressPhoto(avatar)).toBe(true);
  expect(isPlaceholderProgressPhoto(demo)).toBe(true);
  expect(isPlaceholderProgressPhoto(real)).toBe(false);
  expect(filterActivePhotos([sample, avatar, demo, real]).map((item) => item.id)).toEqual(['real']);
});
