import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CoachAdminRepositoryPrisma } from '../../src/modules/coaches/infra/prisma/coach-admin.repository.prisma';

const findFirst = jest.fn();
const findMany = jest.fn();
const repository = new CoachAdminRepositoryPrisma({
  client: { findMany },
  organizationMember: { findFirst },
} as never);

beforeEach(() => {
  findFirst.mockReset();
  findMany.mockReset();
});

it('returns the non-archived client emails of that coach membership, ordered by email', async () => {
  findFirst.mockImplementation(async ({ where }: { where: { role?: Role } }) => {
    if (where.role === Role.ADMIN) {
      return { organizationId: 'org-1' };
    }
    return { id: 'membership-1' };
  });
  findMany.mockResolvedValue([{ email: 'ada@example.com' }, { email: 'bea@example.com' }]);

  await expect(repository.listClientEmails('admin-uid', 'membership-1')).resolves.toEqual([
    'ada@example.com',
    'bea@example.com',
  ]);
  expect(findFirst).toHaveBeenCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({ id: 'membership-1', organizationId: 'org-1', role: Role.COACH }),
    }),
  );
  expect(findMany).toHaveBeenCalledWith({
    orderBy: { email: 'asc' },
    select: { email: true },
    where: { archivedAt: null, coachMembershipId: 'membership-1' },
  });
});

it('returns an empty list when that coach has no active clients', async () => {
  findFirst.mockImplementation(async ({ where }: { where: { role?: Role } }) =>
    where.role === Role.ADMIN ? { organizationId: 'org-1' } : { id: 'membership-1' },
  );
  findMany.mockResolvedValue([]);

  await expect(repository.listClientEmails('admin-uid', 'membership-1')).resolves.toEqual([]);
});

it('rejects a coach membership outside the admin organization', async () => {
  findFirst.mockImplementation(async ({ where }: { where: { role?: Role } }) =>
    where.role === Role.ADMIN ? { organizationId: 'org-1' } : null,
  );

  await expect(repository.listClientEmails('admin-uid', 'other-org')).rejects.toBeInstanceOf(NotFoundException);
  expect(findMany).not.toHaveBeenCalled();
});

it('rejects when the caller has no active admin membership', async () => {
  findFirst.mockResolvedValue(null);

  await expect(repository.listClientEmails('stranger', 'membership-1')).rejects.toBeInstanceOf(ForbiddenException);
  expect(findMany).not.toHaveBeenCalled();
});
