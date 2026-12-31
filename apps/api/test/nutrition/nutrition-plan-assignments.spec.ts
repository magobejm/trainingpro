import { LibraryEditPolicy } from '../../src/modules/library/domain/policies/library-edit.policy';
import { NutritionService } from '../../src/modules/nutrition/application/nutrition.service';
import { NutritionRepository } from '../../src/modules/nutrition/infra/prisma/nutrition.repository';

const coachContext = {
  activeRole: 'coach' as const,
  email: 'coach@example.com',
  roles: ['coach' as const],
  subject: 'u-coach',
};

describe('NutritionRepository.listPlans assigned clients', () => {
  const prisma = {
    nutritionPlan: { findMany: jest.fn() },
    organizationMember: { findFirst: jest.fn() },
  };
  let repo: NutritionRepository;

  beforeEach(() => {
    prisma.organizationMember.findFirst.mockReset().mockResolvedValue({ id: 'cm-1', organizationId: 'org-1' });
    prisma.nutritionPlan.findMany.mockReset().mockResolvedValue([]);
    repo = new NutritionRepository(new LibraryEditPolicy(), prisma as never);
  });

  it('includes active client copies of each library plan for the current coach', async () => {
    await repo.listPlans(coachContext);

    expect(prisma.nutritionPlan.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          derivedPlans: {
            orderBy: [{ createdAt: 'asc' }],
            select: { client: { select: { firstName: true, id: true, lastName: true } } },
            where: { archivedAt: null, client: { is: { archivedAt: null } }, coachMembershipId: 'cm-1' },
          },
        }),
        where: expect.objectContaining({ archivedAt: null, clientId: null, coachMembershipId: 'cm-1' }),
      }),
    );
  });

  it('lists a client whose active plan matches the library plan without a source link', async () => {
    prisma.nutritionPlan.findMany.mockResolvedValueOnce([planRow({ derivedPlans: [] })]).mockResolvedValueOnce([
      {
        client: { firstName: 'Cliente', id: 'c-cinco', lastName: 'Cinco' },
        name: 'Menú semanal 2000 kcal',
        sourcePlanId: null,
        type: 'ESTRUCTURADO',
      },
    ]);

    const [plan] = await repo.listPlans(coachContext);

    expect(plan?.derivedPlans).toEqual([{ client: { firstName: 'Cliente', id: 'c-cinco', lastName: 'Cinco' } }]);
  });

  it('does not treat a client plan with another name as assigned to the library plan', async () => {
    prisma.nutritionPlan.findMany.mockResolvedValueOnce([planRow({ derivedPlans: [] })]).mockResolvedValueOnce([
      {
        client: { firstName: 'Cliente', id: 'c-diez', lastName: 'Diez' },
        name: 'Plan libre 2000 kcal',
        sourcePlanId: null,
        type: 'LIBRE',
      },
    ]);

    const [plan] = await repo.listPlans(coachContext);

    expect(plan?.derivedPlans).toEqual([]);
  });
});

function planRow(overrides: Record<string, unknown> = {}) {
  return {
    archivedAt: null,
    checkpoints: [],
    clientId: null,
    coachMembershipId: 'cm-1',
    content: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    createdBy: null,
    derivedPlans: [],
    description: null,
    id: 'plan-1',
    name: 'Menú semanal 2000 kcal',
    organizationId: 'org-1',
    scope: 'COACH',
    setupData: null,
    sourcePlanId: null,
    strategy: null,
    type: 'ESTRUCTURADO',
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedBy: null,
    ...overrides,
  };
}

describe('NutritionService assigned clients mapping', () => {
  it('returns the clients that hold a copy of each library plan', async () => {
    const repository = {
      listPlans: jest.fn().mockResolvedValue([
        planRow({
          derivedPlans: [
            { client: { firstName: 'Ana', id: 'c-1', lastName: 'López' } },
            { client: null },
            { client: { firstName: 'Luis', id: 'c-2', lastName: 'Pérez' } },
          ],
        }),
      ]),
    };
    const service = new NutritionService(repository as never);

    const [plan] = await service.listPlans(coachContext);

    expect(plan?.assignedClients).toEqual([
      { firstName: 'Ana', id: 'c-1', lastName: 'López' },
      { firstName: 'Luis', id: 'c-2', lastName: 'Pérez' },
    ]);
  });

  it('does not add assignedClients to client-owned plans', async () => {
    const repository = {
      listPlansByClient: jest.fn().mockResolvedValue([planRow({ clientId: 'c-1', sourcePlanId: 'plan-1' })]),
    };
    const service = new NutritionService(repository as never);

    const [plan] = await service.listPlansByClient(coachContext, 'c-1');

    expect(plan).not.toHaveProperty('assignedClients');
  });
});
