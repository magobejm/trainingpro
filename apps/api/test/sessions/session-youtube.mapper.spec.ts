import {
  attachSessionYoutubeUrls,
  buildSessionMediaLookup,
  buildSessionYoutubeLookup,
} from '../../src/modules/sessions/domain/session-youtube.mapper';
import type { SessionInstance, SessionStrengthItem } from '../../src/modules/sessions/domain/session.entity';

describe('buildSessionYoutubeLookup', () => {
  it('maps library youtube urls onto session items by source id', () => {
    const lookup = buildSessionYoutubeLookup({
      cardio: [{ id: 'cardio-1', sourceCardioMethodId: 'cardio-lib' }],
      isometric: [{ id: 'iso-1', sourceIsometricExerciseId: 'iso-lib' }],
      library: {
        cardioMethods: [{ id: 'cardio-lib', youtubeUrl: 'https://youtu.be/cardio' }],
        exercises: [{ id: 'ex-lib', youtubeUrl: 'https://youtu.be/strength' }],
        isometricExercises: [{ id: 'iso-lib', youtubeUrl: 'https://youtu.be/iso' }],
        mobilityExercises: [{ id: 'mob-lib', youtubeUrl: 'https://youtu.be/mob' }],
        plioExercises: [{ id: 'plio-lib', youtubeUrl: 'https://youtu.be/plio' }],
        sports: [],
      },
      mobility: [{ id: 'mob-1', sourceMobilityExerciseId: 'mob-lib' }],
      plio: [{ id: 'plio-1', sourcePlioExerciseId: 'plio-lib' }],
      sport: [],
      strength: [{ id: 'str-1', sourceExerciseId: 'ex-lib' }],
    });

    expect(lookup.get('str-1')).toBe('https://youtu.be/strength');
    expect(lookup.get('cardio-1')).toBe('https://youtu.be/cardio');
    expect(lookup.get('plio-1')).toBe('https://youtu.be/plio');
    expect(lookup.get('mob-1')).toBe('https://youtu.be/mob');
    expect(lookup.get('iso-1')).toBe('https://youtu.be/iso');
  });

  it('maps sport library youtube urls onto session sport items', () => {
    const lookup = buildSessionYoutubeLookup({
      cardio: [],
      isometric: [],
      library: {
        cardioMethods: [],
        exercises: [],
        isometricExercises: [],
        mobilityExercises: [],
        plioExercises: [],
        sports: [{ id: 'sport-lib', youtubeUrl: 'https://youtu.be/sport' }],
      },
      mobility: [],
      plio: [],
      sport: [{ id: 'sport-1', sourceSportId: 'sport-lib' }],
      strength: [],
    });

    expect(lookup.get('sport-1')).toBe('https://youtu.be/sport');
  });

  it('skips blank urls and missing library rows', () => {
    const lookup = buildSessionYoutubeLookup({
      cardio: [],
      isometric: [],
      library: {
        cardioMethods: [],
        exercises: [{ id: 'ex-lib', youtubeUrl: '   ' }],
        isometricExercises: [],
        mobilityExercises: [],
        plioExercises: [],
        sports: [],
      },
      mobility: [],
      plio: [],
      sport: [],
      strength: [
        { id: 'str-1', sourceExerciseId: 'ex-lib' },
        { id: 'str-2', sourceExerciseId: null },
      ],
    });

    expect(lookup.size).toBe(0);
  });
});

describe('attachSessionYoutubeUrls', () => {
  it('copies matched urls onto session items', () => {
    const item = { id: 'str-1', type: 'strength', youtubeUrl: null } as unknown as SessionStrengthItem;
    const session = { items: [item] } as unknown as SessionInstance;
    const next = attachSessionYoutubeUrls(session, new Map([['str-1', 'https://youtu.be/strength']]));

    expect(next.items[0]?.youtubeUrl).toBe('https://youtu.be/strength');
  });
});

describe('session media (image) lookup', () => {
  const empty = { cardio: [], isometric: [], mobility: [], plio: [], sport: [] };
  const libraryOf = (exercises: Array<{ id: string; mediaUrl?: null | string; youtubeUrl: null | string }>) => ({
    cardioMethods: [],
    exercises,
    isometricExercises: [],
    mobilityExercises: [],
    plioExercises: [],
    sports: [],
  });

  it('maps the library image onto the session item', () => {
    const lookup = buildSessionMediaLookup({
      ...empty,
      library: libraryOf([{ id: 'ex-lib', mediaUrl: '/files/ex.png', youtubeUrl: null }]),
      strength: [{ id: 'str-1', sourceExerciseId: 'ex-lib' }],
    });
    expect(lookup.get('str-1')).toBe('/files/ex.png');
  });

  it('skips exercises without image and items without library origin', () => {
    const lookup = buildSessionMediaLookup({
      ...empty,
      library: libraryOf([
        { id: 'ex-lib', mediaUrl: null, youtubeUrl: 'https://youtu.be/x' },
        { id: 'ex-blank', mediaUrl: '  ', youtubeUrl: null },
      ]),
      strength: [
        { id: 'str-1', sourceExerciseId: 'ex-lib' },
        { id: 'str-2', sourceExerciseId: 'ex-blank' },
        { id: 'str-3', sourceExerciseId: null },
      ],
    });
    expect(lookup.size).toBe(0);
  });

  it('keeps the youtube lookup independent from the image', () => {
    const input = {
      ...empty,
      library: libraryOf([{ id: 'ex-lib', mediaUrl: '/files/ex.png', youtubeUrl: 'https://youtu.be/x' }]),
      strength: [{ id: 'str-1', sourceExerciseId: 'ex-lib' }],
    };
    expect(buildSessionYoutubeLookup(input).get('str-1')).toBe('https://youtu.be/x');
  });

  it('attaches mediaUrl, defaulting to null when the library has none', () => {
    const items = [
      { id: 'str-1', type: 'strength', youtubeUrl: null },
      { id: 'str-2', type: 'strength', youtubeUrl: null },
    ] as unknown as SessionStrengthItem[];
    const session = { items } as unknown as SessionInstance;
    const next = attachSessionYoutubeUrls(session, new Map(), new Map([['str-1', '/files/ex.png']]));
    expect(next.items[0]?.mediaUrl).toBe('/files/ex.png');
    expect(next.items[1]?.mediaUrl).toBeNull();
  });
});
