import { LibraryUnifiedService } from '../../src/modules/library/application/library-unified.service';
import { ListUnifiedExercisesQueryDto } from '../../src/modules/library/presentation/dto/list-unified-exercises-query.dto';

function makeModels() {
  const row = (id: string, name: string) => ({
    anatomicalPlaneRef: null,
    coachInstructions: 'Indicaciones',
    description: 'Desc',
    equipmentRef: null,
    id,
    instructions: 'Tec',
    isometricTypeRef: null,
    mediaUrl: null,
    methodTypeRef: { label: 'Continuo' },
    mobilityTypeRefRel: null,
    movementPatternRef: null,
    muscleGroups: [],
    name,
    plioTypeRef: null,
    scope: 'GLOBAL',
    sportTypeRef: null,
    youtubeUrl: null,
  });
  return {
    cardioMethod: { findMany: jest.fn(async () => [row('27204d4f-5264-4b6c-bc2e-b8a790376667', 'Cinta de correr')]) },
    exercise: { findMany: jest.fn(async () => [row('ca93ff6d-927b-496b-9097-bfacccdc2b6a', 'Flexiones de brazos')]) },
    isometricExercise: { findMany: jest.fn(async () => [row('iso-1', 'Plancha isométrica')]) },
    mobilityExercise: { findMany: jest.fn(async () => [row('b2c3d4e5-0002-4000-8000-000000000004', 'Rotaciones')]) },
    plioExercise: { findMany: jest.fn(async () => [row('c30b1f8d-b91d-4fbd-9ba5-e01b104771bc', 'Approach Box Jump')]) },
    sport: { findMany: jest.fn(async () => [row('c3d4e5f6-0003-4000-8000-000000000002', 'Baloncesto')]) },
  };
}

describe('library unified lookup by id (#40)', () => {
  it('accepts non-RFC4122 postgres UUIDs in query DTO', () => {
    const parsed = ListUnifiedExercisesQueryDto.schema.parse({
      baseCategory: 'mobilityTypes',
      id: 'b2c3d4e5-0002-4000-8000-000000000004',
    });
    expect(parsed.id).toBe('b2c3d4e5-0002-4000-8000-000000000004');
  });

  it('resolves item by id directly without applying search filter when search differs', async () => {
    const models = makeModels();
    const service = new LibraryUnifiedService(
      {
        ...models,
        organizationMember: { findFirst: async () => ({ id: 'mem-1' }) },
      } as never,
      {} as never,
    );

    const res = await service.listAllExercises('coach-sub', {
      baseCategory: 'muscleGroups',
      id: 'ca93ff6d-927b-496b-9097-bfacccdc2b6a',
      search: 'Push Ups',
    });

    expect(models.exercise.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: { in: ['ca93ff6d-927b-496b-9097-bfacccdc2b6a'] },
        }),
      }),
    );
    expect(res.items).toHaveLength(1);
    expect(res.items[0]!.name).toBe('Flexiones de brazos');
  });

  it('queries all categories when id is given without baseCategory', async () => {
    const models = makeModels();
    const service = new LibraryUnifiedService(
      {
        ...models,
        organizationMember: { findFirst: async () => ({ id: 'mem-1' }) },
      } as never,
      {} as never,
    );

    await service.listAllExercises('coach-sub', { id: 'c3d4e5f6-0003-4000-8000-000000000002' });
    expect(models.sport.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: { in: ['c3d4e5f6-0003-4000-8000-000000000002'] } }),
      }),
    );
  });

  it('resolves several items at once with ids and keeps the category order', async () => {
    const models = makeModels();
    const service = new LibraryUnifiedService(
      {
        ...models,
        organizationMember: { findFirst: async () => ({ id: 'mem-1' }) },
      } as never,
      {} as never,
    );
    const a = 'c3d4e5f6-0003-4000-8000-000000000002';
    const b = 'ca93ff6d-927b-496b-9097-bfacccdc2b6a';

    await service.listAllExercises('coach-sub', { ids: `${a}, ${b}`, search: 'ignored' });

    expect(models.sport.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ id: { in: [a, b] } }) }),
    );
  });

  it('validates the ids query parameter', () => {
    const schema = ListUnifiedExercisesQueryDto.schema;
    expect(
      schema.safeParse({ ids: 'c3d4e5f6-0003-4000-8000-000000000002,ca93ff6d-927b-496b-9097-bfacccdc2b6a' }).success,
    ).toBe(true);
    expect(schema.safeParse({ ids: 'not-a-uuid' }).success).toBe(false);
  });
});
