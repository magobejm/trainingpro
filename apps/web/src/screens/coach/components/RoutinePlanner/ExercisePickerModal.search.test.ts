import { describe, expect, it } from 'vitest';
import { filterByQuery, rankByQuery } from './ExercisePickerModal.utils';
import { pickerLibraryFilter, PICKER_FILTERS } from './ExercisePickerModal.filters';
import type { LibraryItem } from './ExercisePickerModal.types';
import type { BlockType } from '../../RoutinePlanner.types';

const makeItems = (names: string[]): LibraryItem[] =>
  names.map((name, index) => ({
    id: String(index),
    name,
    description: null,
    notes: null,
    imageUrl: null,
    youtubeUrl: null,
  }));

const items = makeItems(['Press inclinado con mancuernas', 'Extensión de tríceps', 'Sentadilla frontal']);

describe('routine exercise picker search', () => {
  it('matches words in any order with words between them', () => {
    expect(filterByQuery(items, 'mancuernas PRESS').map((item) => item.name)).toEqual(['Press inclinado con mancuernas']);
    expect(filterByQuery(items, 'press mancuernas').map((item) => item.name)).toEqual(['Press inclinado con mancuernas']);
  });
  it('ignores accents, punctuation and repeated whitespace, requiring every word', () => {
    expect(filterByQuery(items, '  TRICEPS   extension! ')[0]?.name).toBe('Extensión de tríceps');
    expect(filterByQuery(items, 'mancuernas sentadilla')).toEqual([]);
    expect(filterByQuery(items, ' ')).toEqual(items);
  });
  it('uses the library category and filter for every block type without leaking other categories', () => {
    for (const type of Object.keys(PICKER_FILTERS) as BlockType[]) {
      const config = PICKER_FILTERS[type];
      expect(pickerLibraryFilter(type, { categoryIds: ['selected'], equipmentIds: [] })).toEqual({
        baseCategory: config.catalog,
        [config.filter]: ['selected'],
      });
    }
    expect(pickerLibraryFilter('mobility', { categoryIds: [], equipmentIds: [] })).toEqual({
      baseCategory: 'mobilityTypes',
      mobilityTypeIds: [],
    });
  });

  it('ranks exact and prefix phrase matches ahead of partial/substring matches for "Remo en T"', () => {
    const remoCatalog = makeItems([
      'Remo al mentón con barra',
      'Remo al mentón en máquina Smith',
      'Remo convergente',
      'Remo en polea alta unilateral',
      'Remo en T con apoyo',
      'Remo en T',
      'Remo sentado en máquina',
      'Remo unilateral en polea',
    ]);
    const ranked = filterByQuery(remoCatalog, 'Remo en T').map((item) => item.name);
    expect(ranked[0]).toBe('Remo en T');
    expect(ranked[1]).toBe('Remo en T con apoyo');
    expect(ranked.length).toBeGreaterThan(2);
  });

  it('orders results across all relevance tiers with alphabetical tie-breaking', () => {
    const tieredCatalog = makeItems([
      'Súperpress abancado',
      'Pressing bancada',
      'Banca para press',
      'Máquina press banca',
      'Press bancario',
      'Press banca inclinado',
      'Press banca declinado',
      'Press banca',
    ]);
    expect(rankByQuery(tieredCatalog, 'press banca').map((item) => item.name)).toEqual([
      'Press banca',
      'Press banca declinado',
      'Press banca inclinado',
      'Press bancario',
      'Máquina press banca',
      'Banca para press',
      'Pressing bancada',
      'Súperpress abancado',
    ]);
  });

  it('ranks exact case- and diacritic-insensitive matches first', () => {
    const tricepsCatalog = makeItems([
      'Extensión de tríceps en polea',
      'Extensión de tríceps con mancuerna',
      'Extensión de tríceps',
    ]);
    const ranked = filterByQuery(tricepsCatalog, 'extension de triceps').map((item) => item.name);
    expect(ranked).toEqual(['Extensión de tríceps', 'Extensión de tríceps con mancuerna', 'Extensión de tríceps en polea']);
  });
});
