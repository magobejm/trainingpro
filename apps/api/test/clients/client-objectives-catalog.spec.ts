import { ClientRepositoryPrisma } from '../../src/modules/clients/infra/prisma/client.repository.prisma';

const TEST_UUID = '3f2a9c1e-7b4d-4e8a-9c2f-1a5b6d7e8f90';

function row(code: string, label: string) {
  return { code, id: `id-${code}`, isDefault: false, label, sortOrder: 0 };
}

describe('ClientRepositoryPrisma.listObjectives (#283)', () => {
  it('hides test rows whose code is a UUID and keeps real objectives in order', async () => {
    const findMany = jest
      .fn()
      .mockResolvedValue([
        row('hypertrophy', 'Hipertrofia'),
        row(TEST_UUID, 'Objetivo de prueba TP-33 (3f2a9c1e)'),
        row(TEST_UUID.toUpperCase(), 'Objetivo de prueba TP-33 (3F2A9C1E)'),
        row('fat_loss', 'Pérdida de grasa'),
      ]);
    const repo = new ClientRepositoryPrisma({ clientObjective: { findMany } } as never);

    const result = await repo.listObjectives();

    expect(result.map((item) => item.code)).toEqual(['hypertrophy', 'fat_loss']);
  });
});
