import { ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthContext } from '../../src/common/auth-context/auth-context';
import { PhysicalTestsService } from '../../src/modules/physical-tests/application/physical-tests.service';
import { PhysicalTestsRepository } from '../../src/modules/physical-tests/infra/prisma/physical-tests.repository';

const coach: AuthContext = { activeRole: 'coach', email: 'c@x.dev', roles: ['coach'], subject: 'coach-1' };

function build(membership: { id: string; organizationId: string } | null) {
  const prisma = {
    organizationMember: {
      findFirst: jest.fn().mockResolvedValue(membership),
    },
    physicalTest: {
      findMany: jest.fn().mockResolvedValue([
        {
          category: 'CARDIO',
          code: 'cooper',
          id: 'test-1',
          level: null,
          name: 'Test de Cooper',
          normTables: {},
          objective: 'VO2max',
          options: {},
          sortOrder: 1,
          whatToDo: 'Run 12 min',
          whatToMeasure: 'Distance',
        },
      ]),
    },
  };
  const repository = new PhysicalTestsRepository(prisma as never);
  const service = new PhysicalTestsService(repository);
  return { prisma, service };
}

describe('PhysicalTestsService.listCatalog', () => {
  it('throws ForbiddenException when active coach OrganizationMember is missing', async () => {
    const { prisma, service } = build(null);

    await expect(service.listCatalog(coach)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.organizationMember.findFirst).toHaveBeenCalledWith({
      where: {
        archivedAt: null,
        isActive: true,
        role: Role.COACH,
        user: { supabaseUid: 'coach-1' },
      },
      select: { id: true, organizationId: true },
    });
    expect(prisma.physicalTest.findMany).not.toHaveBeenCalled();
  });

  it('lists the catalog when active coach OrganizationMember exists', async () => {
    const { prisma, service } = build({ id: 'mem-1', organizationId: 'org-1' });

    const catalog = await service.listCatalog(coach);

    expect(catalog).toHaveLength(1);
    expect(catalog[0]).toMatchObject({ code: 'cooper', id: 'test-1', name: 'Test de Cooper' });
    expect(prisma.physicalTest.findMany).toHaveBeenCalledTimes(1);
  });
});
