// Standalone seed runner: `npm run db:seed` (Prisma mode)
import { PrismaClient } from '@prisma/client';
import { runPrismaSeed } from '../src/repositories/prisma/prisma.seed';
import 'dotenv/config';

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    await runPrismaSeed(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
