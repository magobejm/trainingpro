import { PrismaService } from '../src/common/prisma/prisma.service';
import { LibrarySeedService } from '../src/modules/library/application/library-seed.service';

/** Explicit catalog maintenance, independent of opening or filtering the library. */
async function main(): Promise<void> {
  const prisma = new PrismaService();
  try {
    const library = new LibrarySeedService(prisma);
    await library.seedBiomechanics();
    const mobility = await library.seedMobilityLibrary();
    const sports = await library.seedSportsLibrary();
    console.info(`Library prepared. Added ${mobility.seeded} mobility exercises and ${sports.seeded} sports.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
