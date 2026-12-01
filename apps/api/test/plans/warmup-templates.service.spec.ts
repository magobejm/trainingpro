import { WarmupTemplatesService } from '../../src/modules/plans/application/services/warmup-templates.service';

const CONTEXT = { subject: 'coach-uid' } as never;
const TEMPLATE_ID = '11111111-1111-4111-8111-111111111111';

function buildService() {
  const tx = {
    $executeRawUnsafe: jest.fn().mockResolvedValue(1),
    $queryRawUnsafe: jest.fn().mockResolvedValue([{ templateVersion: 2 }]),
  };
  const prisma = {
    $executeRawUnsafe: jest.fn().mockResolvedValue(1),
    $queryRawUnsafe: jest.fn().mockImplementation(async (sql: string) => {
      if (sql.includes('SELECT id, scope')) return [{ id: TEMPLATE_ID, scope: 'COACH' }];
      if (sql.includes('WHERE id = $1::uuid')) {
        return [
          {
            coachMembershipId: 'm1',
            createdAt: new Date(),
            id: TEMPLATE_ID,
            name: 'Warmup A',
            scope: 'COACH',
            templateVersion: 3,
            updatedAt: new Date(),
          },
        ];
      }
      return [];
    }),
    $transaction: jest.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
    organizationMember: { findFirst: jest.fn().mockResolvedValue({ id: 'm1', organizationId: 'org-1' }) },
  };
  return { prisma, service: new WarmupTemplatesService(prisma as never), tx };
}

describe('WarmupTemplatesService transactions', () => {
  it('wraps create insert + replaceItems in a single $transaction', async () => {
    const { prisma, service, tx } = buildService();
    await service.create(CONTEXT, {
      items: [{ blockType: 'strength', displayName: 'Band Pull-Apart', lockedFields: [], sortOrder: 0 }],
      name: 'Warmup A',
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.$executeRawUnsafe).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO warmup_template '),
      expect.any(String),
      'org-1',
      'm1',
      'Warmup A',
      'coach-uid',
      null,
    );
    expect(tx.$executeRawUnsafe).toHaveBeenCalledWith(
      expect.stringContaining('DELETE FROM warmup_template_item'),
      expect.any(String),
    );
    expect(prisma.$executeRawUnsafe).not.toHaveBeenCalled();
  });

  it('wraps update version check, header update and replaceItems in $transaction and propagates failure', async () => {
    const { prisma, service, tx } = buildService();
    tx.$executeRawUnsafe.mockImplementation(async (sql: string) => {
      if (sql.includes('INSERT INTO warmup_template_item')) {
        throw new Error('insert item failed');
      }
      return 1;
    });
    await expect(
      service.update(CONTEXT, TEMPLATE_ID, {
        expectedTemplateVersion: 2,
        items: [{ blockType: 'strength', displayName: 'Band Pull-Apart', lockedFields: [], sortOrder: 0 }],
        name: 'Warmup Updated',
      }),
    ).rejects.toThrow('insert item failed');
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.$executeRawUnsafe).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE warmup_template'),
      'Warmup Updated',
      TEMPLATE_ID,
      2,
    );
    expect(tx.$executeRawUnsafe).toHaveBeenCalledWith(
      expect.stringContaining('DELETE FROM warmup_template_item'),
      TEMPLATE_ID,
    );
    expect(prisma.$executeRawUnsafe).not.toHaveBeenCalled();
  });
});
