import { randomUUID } from 'crypto';
import {
  Category,
  CategoryDto,
  DifficultyLevel,
  PaginatedResult,
  Prompt,
  PromptFilters,
  SubCategory,
  User,
} from '../../models/entities';
import { ICategoryRepository, IPromptRepository, IUserRepository } from '../interfaces';
import { DEMO_LEARNER, SEED_CATEGORIES, SEED_LESSONS } from '../seedData';
import { normalizeIsraeliPhone } from '../../utils/phone';
import { logger } from '../../utils/logger';

type StoredUser = User & { passwordHash?: string };
type StoredPrompt = Prompt;

interface RepoBundle {
  users: IUserRepository;
  categories: ICategoryRepository;
  prompts: IPromptRepository;
  seed: (admin?: { email: string; passwordHash: string; name: string; phone: string }) => Promise<void>;
}

export function createMemoryRepositories(): RepoBundle {
  const users: StoredUser[] = [];
  const categories: (Category & { subCategories: SubCategory[] })[] = [];
  const prompts: StoredPrompt[] = [];

  const userRepo: IUserRepository = {
    async create(data) {
      const user: StoredUser = {
        id: randomUUID(),
        name: data.name,
        phone: data.phone,
        role: data.role ?? 'user',
        email: data.email ?? null,
        passwordHash: data.passwordHash,
        createdAt: new Date(),
      };
      users.push(user);
      return { ...user };
    },
    async findByPhone(phone) {
      const u = users.find((x) => x.phone === phone);
      return u ? { ...u } : null;
    },
    async findByEmail(email) {
      const e = email.toLowerCase();
      const u = users.find((x) => x.email?.toLowerCase() === e);
      return u ? { ...u } : null;
    },
    async findById(id) {
      const u = users.find((x) => x.id === id);
      return u ? { ...u } : null;
    },
    async count() {
      return users.length;
    },
    async listPaged(opts) {
      let rows = users.map((u) => {
        const ups = prompts.filter((p) => p.userId === u.id);
        const last = ups.length ? Math.max(...ups.map((p) => p.createdAt.getTime())) : null;
        return { ...u, promptCount: ups.length, lastActivityAt: last ? new Date(last) : null };
      });
      if (opts.search) {
        const q = opts.search.toLowerCase();
        rows = rows.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.phone.includes(q) ||
            (u.email ?? '').toLowerCase().includes(q)
        );
      }
      const dir = opts.sortOrder === 'asc' ? 1 : -1;
      rows.sort((a, b) => {
        if (opts.sortBy === 'name') return dir * a.name.localeCompare(b.name, 'he');
        if (opts.sortBy === 'prompt_count') return dir * (a.promptCount - b.promptCount);
        return dir * (a.createdAt.getTime() - b.createdAt.getTime());
      });
      const total = rows.length;
      const start = (opts.page - 1) * opts.limit;
      return {
        items: rows.slice(start, start + opts.limit),
        total,
        page: opts.page,
        limit: opts.limit,
        totalPages: Math.max(1, Math.ceil(total / opts.limit)),
      };
    },
    async findByIdWithHistory(id, page, limit) {
      const user = users.find((x) => x.id === id);
      if (!user) return null;
      const mine = prompts
        .filter((p) => p.userId === id)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      const start = (page - 1) * limit;
      return {
        user: { ...user },
        prompts: {
          items: mine.slice(start, start + limit),
          total: mine.length,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(mine.length / limit)),
        },
      };
    },
  };

  const findCategoryById = (id: string): (Category & { subCategories: SubCategory[] }) | undefined =>
    categories.find((c) => c.id === id);

  const categoryRepo: ICategoryRepository = {
    async listWithCounts(): Promise<CategoryDto[]> {
      return categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        icon: c.icon,
        subCategories: c.subCategories.map((s) => ({
          id: s.id,
          name: s.name,
          slug: s.slug,
          categoryId: c.id,
        })),
        promptsCount: prompts.filter((p) => p.categoryId === c.id).length,
      }));
    },
    async findById(id) {
      const c = findCategoryById(id);
      return c ? { ...c } : null;
    },
    async findSubCategoryById(id) {
      for (const c of categories) {
        const s = c.subCategories.find((x) => x.id === id);
        if (s) return { ...s };
      }
      return null;
    },
    async createCategory(data) {
      const c: Category & { subCategories: SubCategory[] } = {
        id: randomUUID(),
        name: data.name,
        slug: data.slug,
        description: data.description ?? null,
        icon: data.icon ?? null,
        createdAt: new Date(),
        subCategories: [],
      };
      categories.push(c);
      return { ...c };
    },
    async createSubCategory(data) {
      const cat = findCategoryById(data.categoryId);
      if (!cat) throw new Error('Category not found');
      const s: SubCategory = {
        id: randomUUID(),
        name: data.name,
        slug: data.slug,
        categoryId: data.categoryId,
        createdAt: new Date(),
      };
      cat.subCategories.push(s);
      return { ...s };
    },
    async deleteCategory(id) {
      const idx = categories.findIndex((c) => c.id === id);
      if (idx >= 0) categories.splice(idx, 1);
    },
    async hasPromptsForCategory(id) {
      return prompts.some((p) => p.categoryId === id);
    },
    async seedIfEmpty(_seed?: { categories: { name: string; slug: string; description: string; icon: string; subCategories: string[] }[] }): Promise<void> {
      if (categories.length > 0) return;
      for (const cat of SEED_CATEGORIES) {
        const c = await categoryRepo.createCategory({
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          icon: cat.icon,
        });
        for (const sub of cat.subCategories) {
          await categoryRepo.createSubCategory({ name: sub.name, slug: sub.slug, categoryId: c.id });
        }
      }
    },
    async seedAdminIfMissing() {
      // Handled by seedMemory() below (needs env-driven admin config)
    },
    async seedDemoData() {
      // Handled by seedMemory() below
    },
  };

  const applyFilters = (rows: StoredPrompt[], filters: PromptFilters): StoredPrompt[] => {
    let out = rows;
    if (filters.userId) out = out.filter((p) => p.userId === filters.userId);
    if (filters.categoryId) out = out.filter((p) => p.categoryId === filters.categoryId);
    if (filters.subCategoryId) out = out.filter((p) => p.subCategoryId === filters.subCategoryId);
    if (filters.isFavorite !== undefined) out = out.filter((p) => p.isFavorite === filters.isFavorite);
    if (filters.aiProvider) out = out.filter((p) => p.aiProvider === filters.aiProvider);
    if (filters.search) {
      const q = filters.search.toLowerCase();
      out = out.filter(
        (p) => p.prompt.toLowerCase().includes(q) || p.response.toLowerCase().includes(q)
      );
    }
    if (filters.dateFrom) {
      const from = new Date(filters.dateFrom);
      out = out.filter((p) => p.createdAt >= from);
    }
    if (filters.dateTo) {
      const to = new Date(filters.dateTo);
      to.setHours(23, 59, 59, 999);
      out = out.filter((p) => p.createdAt <= to);
    }
    return out;
  };

  const paged = (
    rows: StoredPrompt[],
    page: number,
    limit: number,
    sort: 'newest' | 'oldest'
  ): PaginatedResult<Prompt> => {
    rows.sort((a, b) =>
      sort === 'newest'
        ? b.createdAt.getTime() - a.createdAt.getTime()
        : a.createdAt.getTime() - b.createdAt.getTime()
    );
    const total = rows.length;
    const start = (page - 1) * limit;
    return {
      items: rows.slice(start, start + limit),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  };

  const promptRepo: IPromptRepository = {
    async create(data) {
      const p: StoredPrompt = {
        id: randomUUID(),
        userId: data.userId,
        categoryId: data.categoryId,
        subCategoryId: data.subCategoryId,
        prompt: data.prompt,
        response: data.response,
        difficultyLevel: data.difficultyLevel,
        aiProvider: data.aiProvider,
        aiModel: data.aiModel,
        isFallback: data.isFallback,
        fallbackReason: data.fallbackReason,
        tokensUsed: data.tokensUsed,
        latencyMs: data.latencyMs,
        isFavorite: false,
        createdAt: new Date(),
      };
      prompts.push(p);
      return { ...p };
    },
    async listForUser(userId, filters) {
      return paged(applyFilters(prompts, { ...filters, userId }), filters.page, filters.limit, filters.sort);
    },
    async listAll(filters) {
      return paged(applyFilters(prompts, filters), filters.page, filters.limit, filters.sort);
    },
    async findById(id) {
      const p = prompts.find((x) => x.id === id);
      return p ? { ...p } : null;
    },
    async setFavorite(id, isFavorite) {
      const p = prompts.find((x) => x.id === id);
      if (!p) return null;
      p.isFavorite = isFavorite;
      return { ...p };
    },
    async remove(id) {
      const idx = prompts.findIndex((x) => x.id === id);
      if (idx < 0) return false;
      prompts.splice(idx, 1);
      return true;
    },
    async count() {
      return prompts.length;
    },
    async userStats(userId) {
      const mine = prompts.filter((p) => p.userId === userId);
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      return {
        totalLessons: mine.length,
        favoriteCount: mine.filter((p) => p.isFavorite).length,
        lessonsThisWeek: mine.filter((p) => p.createdAt >= weekAgo).length,
      };
    },
    async topCategoryForUser(userId) {
      const mine = prompts.filter((p) => p.userId === userId);
      if (!mine.length) return null;
      const counts = new Map<string, number>();
      for (const p of mine) counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
      let best: { id: string; n: number } | null = null;
      for (const [id, n] of counts) if (!best || n > best.n) best = { id, n };
      if (!best) return null;
      return findCategoryById(best.id)?.name ?? null;
    },
  };

  async function seed(admin?: {
    email: string;
    passwordHash: string;
    name: string;
    phone: string;
  }): Promise<void> {
    await categoryRepo.seedIfEmpty();

    if (admin) {
      const existingAdmin = await userRepo.findByEmail(admin.email);
      if (!existingAdmin) {
        await userRepo.create({
          name: admin.name,
          phone: admin.phone,
          role: 'admin',
          email: admin.email,
          passwordHash: admin.passwordHash,
        });
        logger.info('Seeded admin account from environment', { email: admin.email });
      }
    }

    const demoPhone = normalizeIsraeliPhone(DEMO_LEARNER.phone) ?? DEMO_LEARNER.phone;
    const existingDemo = await userRepo.findByPhone(demoPhone);
    const demoUser = existingDemo ?? (await userRepo.create({ name: DEMO_LEARNER.name, phone: demoPhone }));

    for (const lesson of SEED_LESSONS) {
      const cat = SEED_CATEGORIES.find((c) => c.slug === lesson.categorySlug);
      if (!cat) continue;
      const fullCat = categories.find((c) => c.slug === lesson.categorySlug);
      const sub = fullCat?.subCategories.find((s) => s.name === lesson.subCategoryName);
      if (!fullCat || !sub) continue;
      // Idempotent: skip if this exact demo lesson already exists
      const exists = prompts.some((p) => p.userId === demoUser.id && p.prompt === lesson.prompt);
      if (exists) continue;
      await promptRepo.create({
        userId: demoUser.id,
        categoryId: fullCat.id,
        subCategoryId: sub.id,
        prompt: lesson.prompt,
        response: lesson.response,
        difficultyLevel: lesson.difficultyLevel as DifficultyLevel,
        aiProvider: 'mock',
        aiModel: 'seed-mock-v1',
        isFallback: true,
        fallbackReason: 'seed_data',
        tokensUsed: null,
        latencyMs: 12,
      });
    }
  }

  return { users: userRepo, categories: categoryRepo, prompts: promptRepo, seed };
}
