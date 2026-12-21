import { PrismaClient } from '@prisma/client';
import { loadEnv } from '../config/env';
import { isMemoryMode, resolveStorageDriver, type StorageDriver } from '../config/database';
import { logger } from '../utils/logger';
import { ICategoryRepository, IPromptRepository, IUserRepository } from './interfaces';
import { createMemoryRepositories } from './memory/memory.repositories';
import { PrismaCategoryRepository, PrismaPromptRepository, PrismaUserRepository } from './prisma/prisma.repositories';
import bcrypt from 'bcryptjs';
import { normalizeIsraeliPhone } from '../utils/phone';

export interface Repositories {
  driver: StorageDriver;
  users: IUserRepository;
  categories: ICategoryRepository;
  prompts: IPromptRepository;
  seed: () => Promise<void>;
}

let prismaClient: PrismaClient | null = null;

export function getPrismaClient(): PrismaClient | null {
  return prismaClient;
}

export async function initRepositories(): Promise<Repositories> {
  const env = loadEnv();
  let driver = resolveStorageDriver();

  if (driver === 'postgres') {
    try {
      prismaClient = new PrismaClient();
      await prismaClient.$queryRaw`SELECT 1`;
      logger.info('PostgreSQL storage connected', { driver: 'postgres' });
    } catch (err) {
      logger.error('PostgreSQL connection failed', {
        error: err instanceof Error ? err.message : String(err),
      });
      prismaClient = null;
      if (env.NODE_ENV === 'production') {
        throw err;
      }
      if (process.env.STORAGE_DRIVER === 'postgres') {
        // Explicitly requested postgres — do not silently downgrade
        throw err;
      }
      logger.warn('Falling back to in-memory storage (non-production)');
      driver = 'memory';
    }
  }

  if (driver === 'memory') {
    logger.warn(
      [
        'Using in-memory storage (STORAGE_DRIVER=memory).',
        'Data will NOT persist across restarts.',
        'To enable PostgreSQL persistence set DATABASE_URL and STORAGE_DRIVER=postgres,',
        'then run: npm run db:migrate && npm run db:seed',
      ].join(' ')
    );
    const mem = createMemoryRepositories();
    await mem.seed(await buildAdminSeed());
    return { driver: 'memory', ...mem };
  }

  const prisma = prismaClient as PrismaClient;
  return {
    driver: 'postgres',
    users: new PrismaUserRepository(prisma),
    categories: new PrismaCategoryRepository(prisma),
    prompts: new PrismaPromptRepository(prisma),
    seed: async () => {
      const { runPrismaSeed } = await import('./prisma/prisma.seed');
      await runPrismaSeed(prisma);
    },
  };
}

async function buildAdminSeed(): Promise<
  { email: string; passwordHash: string; name: string; phone: string } | undefined
> {
  const env = loadEnv();
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) return undefined;
  return {
    email: env.ADMIN_EMAIL.toLowerCase(),
    passwordHash: await bcrypt.hash(env.ADMIN_PASSWORD, 10),
    name: env.ADMIN_NAME || 'Admin',
    phone: normalizeIsraeliPhone(env.ADMIN_PHONE || '0500000000') ?? '0500000000',
  };
}

export {
  createMemoryRepositories,
  isMemoryMode,
};
