import { ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthContext } from '../../src/common/auth-context/auth-context';
import { AnalyzeTechniqueUseCase } from '../../src/modules/ai-evaluator/usecases/analyze-technique.usecase';

const coach: AuthContext = { activeRole: 'coach', email: 'c@x.dev', roles: ['coach'], subject: 'coach-1' };
const client: AuthContext = { activeRole: 'client', email: 'u@x.dev', roles: ['client'], subject: 'client-1' };

function build(membership: { id: string } | null) {
  const gemini = {
    generateJson: jest.fn().mockResolvedValue({ score_seguridad: 90 }),
    isConfigured: () => true,
  };
  const prisma = {
    organizationMember: {
      findFirst: jest.fn().mockResolvedValue(membership),
    },
  };
  const access = { assertAccess: jest.fn() };
  const storage = { download: jest.fn() };
  const useCase = new AnalyzeTechniqueUseCase(gemini as never, prisma as never, access as never, storage as never);
  return { gemini, prisma, useCase };
}

const jpegFile = {
  buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  mimetype: 'image/jpeg',
  size: 4,
} as Express.Multer.File;

describe('AnalyzeTechniqueUseCase.execute', () => {
  it('rejects non-coach activeRole before checking file or calling Gemini', async () => {
    const { gemini, prisma, useCase } = build({ id: 'mem-1' });

    await expect(useCase.execute(client, undefined)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.organizationMember.findFirst).not.toHaveBeenCalled();
    expect(gemini.generateJson).not.toHaveBeenCalled();
  });

  it('rejects missing OrganizationMember with ForbiddenException without calling Gemini', async () => {
    const { gemini, prisma, useCase } = build(null);

    await expect(useCase.execute(coach, undefined)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.organizationMember.findFirst).toHaveBeenCalledWith({
      where: {
        archivedAt: null,
        isActive: true,
        role: Role.COACH,
        user: { supabaseUid: 'coach-1' },
      },
      select: { id: true },
    });
    expect(gemini.generateJson).not.toHaveBeenCalled();
  });

  it('allows an active coach and calls Gemini', async () => {
    const { gemini, prisma, useCase } = build({ id: 'mem-1' });

    await expect(useCase.execute(coach, jpegFile, 'Sentadilla')).resolves.toEqual({ score_seguridad: 90 });
    expect(prisma.organizationMember.findFirst).toHaveBeenCalledWith({
      where: {
        archivedAt: null,
        isActive: true,
        role: Role.COACH,
        user: { supabaseUid: 'coach-1' },
      },
      select: { id: true },
    });
    expect(gemini.generateJson).toHaveBeenCalledTimes(1);
  });
});
