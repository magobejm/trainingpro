import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CoachAdminRepositoryPrisma } from '../../src/modules/coaches/infra/prisma/coach-admin.repository.prisma';

const findFirst = jest.fn();
const repository = new CoachAdminRepositoryPrisma({ organizationMember: { findFirst } } as never);

beforeEach(() => {
  findFirst.mockReset();
});

it('returns the email of an archived coach in the admin organization', async () => {
  findFirst.mockImplementation(async ({ where }: { where: { role?: Role } }) => {
    if (where.role === Role.ADMIN) {
      return { organizationId: 'org-1' };
    }
    return { user: { email: 'archived@example.com' } };
  });

  await expect(repository.findCoachEmail('admin-uid', 'membership-1')).resolves.toBe('archived@example.com');
  expect(findFirst).toHaveBeenCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({ id: 'membership-1', organizationId: 'org-1', role: Role.COACH }),
    }),
  );
});

it('rejects a coach outside the admin organization', async () => {
  findFirst.mockImplementation(async ({ where }: { where: { role?: Role } }) =>
    where.role === Role.ADMIN ? { organizationId: 'org-1' } : null,
  );

  await expect(repository.findCoachEmail('admin-uid', 'other-org')).rejects.toBeInstanceOf(NotFoundException);
});

it('rejects when the caller has no active admin membership', async () => {
  findFirst.mockResolvedValue(null);

  await expect(repository.findCoachEmail('stranger', 'membership-1')).rejects.toBeInstanceOf(ForbiddenException);
});
