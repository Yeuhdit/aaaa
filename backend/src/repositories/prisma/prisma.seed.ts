import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { SEED_CATEGORIES, SEED_LESSONS, DEMO_LEARNER } from '../../repositories/seedData';
import { normalizeIsraeliPhone } from '../../utils/phone';
import { logger } from '../../utils/logger';

/**
 * Idempotent Prisma seed: categories, sub-categories, env-driven admin account
 * and a demo learner with realistic pre-seeded lessons.
 */
export async function runPrismaSeed(prisma: PrismaClient): Promise<void> {
  // 1) Categories + sub-categories
  for (const cat of SEED_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: { name: cat.name, slug: cat.slug, description: cat.description, icon: cat.icon },
    });
    const full = await prisma.category.findUnique({
      where: { slug: cat.slug },
      include: { subCategories: true },
    });
    if (!full) continue;
    for (const sub of cat.subCategories) {
      const exists = full.subCategories.some((s) => s.slug === sub.slug);
      if (!exists) {
        await prisma.subCategory.create({
          data: { name: sub.name, slug: sub.slug, categoryId: full.id },
        });
      }
    }
  }

  // 2) Admin from environment (never hardcoded)
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME, ADMIN_PHONE } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const existing = await prisma.user.findUnique({ where: { email: ADMIN_EMAIL.toLowerCase() } });
    if (!existing) {
      await prisma.user.create({
        data: {
          name: ADMIN_NAME || 'Admin',
          phone: normalizeIsraeliPhone(ADMIN_PHONE || '0500000000') ?? '0500000000',
          role: 'admin',
          email: ADMIN_EMAIL.toLowerCase(),
          passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
        },
      });
      logger.info('Seeded admin account', { email: ADMIN_EMAIL.toLowerCase() });
    }
  } else {
    logger.warn(
      'ADMIN_EMAIL / ADMIN_PASSWORD not set — no admin account created. ' +
        'Set them in .env and re-run `npm run db:seed` to enable admin login.'
    );
  }

  // 3) Demo learner + pre-seeded lessons
  const demoPhone = normalizeIsraeliPhone(DEMO_LEARNER.phone) ?? DEMO_LEARNER.phone;
  const demo = await prisma.user.upsert({
    where: { phone: demoPhone },
    update: {},
    create: { name: DEMO_LEARNER.name, phone: demoPhone },
  });

  for (const lesson of SEED_LESSONS) {
    const cat = await prisma.category.findUnique({
      where: { slug: lesson.categorySlug },
      include: { subCategories: true },
    });
    if (!cat) continue;
    const sub = cat.subCategories.find((s) => s.name === lesson.subCategoryName);
    if (!sub) continue;
    const exists = await prisma.prompt.findFirst({
      where: { userId: demo.id, prompt: lesson.prompt },
    });
    if (exists) continue;
    await prisma.prompt.create({
      data: {
        userId: demo.id,
        categoryId: cat.id,
        subCategoryId: sub.id,
        prompt: lesson.prompt,
        response: lesson.response,
        difficultyLevel: lesson.difficultyLevel,
        aiProvider: 'mock',
        aiModel: 'seed-mock-v1',
        isFallback: true,
        fallbackReason: 'seed_data',
        latencyMs: 12,
      },
    });
  }

  logger.info('Seed completed (idempotent)');
}
