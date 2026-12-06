import { historyColumns, historyCell, historyDate } from '../exercise-history.utils';

describe('previous workout cards', () => {
  it('includes every recorded variable and zero, but no prescribed or empty columns', () => {
    const columns = historyColumns([
      { itemId: 'a', setIndex: 1, weightDoneKg: 0, repsDone: 12, effortRir: 0, restSecondsDone: 60 },
      {
        itemId: 'a',
        setIndex: 2,
        durationSecondsDone: 45,
        romDone: '3',
        heartRateDone: 140,
        hrMaxPctDone: 80,
        hrReservePctDone: 60,
        distanceDoneMeters: 200,
        effortRpe: 7.5,
      },
    ]);
    expect(columns.map((column) => column.key)).toEqual([
      'repsDone',
      'weightDoneKg',
      'effortRpe',
      'hrMaxPctDone',
      'durationSecondsDone',
      'distanceDoneMeters',
      'heartRateDone',
      'effortRir',
      'hrReservePctDone',
      'romDone',
      'restSecondsDone',
    ]);
    expect(historyColumns([{ itemId: 'a', setIndex: 1, repsDone: null, romDone: '' }])).toEqual([]);
    expect(historyCell(0)).toBe('0');
    expect(historyCell(null)).toBe('—');
    expect(historyCell(7.5)).toBe('7.5');
  });
  it('formats date-only values without a timezone shift', () => {
    expect(historyDate('2026-10-12', 'es')).toBe('12/10/2026');
  });
});

it('formats distances in km and durations as a clock', () => {
  expect(historyCell(1250, 'distanceDoneMeters', 'cardio')).toBe('1.25');
  expect(historyCell(150, 'durationSecondsDone', 'sport')).toBe('2 min 30 s');
  expect(historyCell(45, 'durationSecondsDone', 'plio')).toBe('45 s');
  expect(historyCell(90, 'restSecondsDone')).toBe('1 min 30 s');
});

it('converts column headers and cell values when lb or mi are active', () => {
  const imperial = { distanceUnit: 'mi' as const, weightUnit: 'lb' as const };
  const cols = historyColumns([{ itemId: 'a', setIndex: 1, weightDoneKg: 80, distanceDoneMeters: 5000 }], 'sport', imperial);
  expect(cols.find((col) => col.key === 'weightDoneKg')?.unit).toBe('lb');
  expect(cols.find((col) => col.key === 'distanceDoneMeters')?.unit).toBe('mi');
  expect(historyCell(80, 'weightDoneKg', 'strength', imperial)).toBe('176.4');
  expect(historyCell(5000, 'distanceDoneMeters', 'cardio', imperial)).toBe('3.11');
  expect(historyCell(0, 'weightDoneKg', 'strength', imperial)).toBe('0');
  expect(historyCell(Number.NaN, 'distanceDoneMeters', 'cardio', imperial)).toBe('—');
  // Zero-loss metric passthrough
  expect(historyCell(82.345, 'weightDoneKg', 'strength', { distanceUnit: 'km', weightUnit: 'kg' })).toBe('82.345');
});
