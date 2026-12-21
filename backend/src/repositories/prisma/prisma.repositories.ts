import { PrismaClient, Prisma } from '@prisma/client';
import {
  Category,
  CategoryDto,
  PaginatedResult,
  Prompt,
  PromptFilters,
  SubCategory,
  User,
} from '../../models/entities';
import { ICategoryRepository, IPromptRepository, IUserRepository } from '../interfaces';

type Db = PrismaClient | Prisma.TransactionClient;

function toUserDto(u: {
  id: string;
  name: string;
  phone: string;
  role: string;
  email: string | null;
  createdAt: Date;
}): User {
  return {
    id: u.id,
    name: u.name,
    phone: u.phone,
    role: u.role as User['role'],
    email: u.email,
    createdAt: u.createdAt,
  };
}

function toPromptDto(p: Prisma.PromptGetPayload<{ include: { category: true; subCategory: true } }>): Prompt {
  return {
    id: p.id,
    userId: p.userId,
    categoryId: p.categoryId,
    subCategoryId: p.subCategoryId,
    prompt: p.prompt,
    response: p.response,
    difficultyLevel: p.difficultyLevel as Prompt['difficultyLevel'],
    aiProvider: p.aiProvider as Prompt['aiProvider'],
    aiModel: p.aiModel,
    isFallback: p.isFallback,
    fallbackReason: p.fallbackReason,
    tokensUsed: p.tokensUsed,
    latencyMs: p.latencyMs,
    isFavorite: p.isFavorite,
    createdAt: p.createdAt,
  };
}

export class PrismaUserRepository implements IUserRepository {
  constructor(private db: Db) {}

  async create(data: {
    name: string;
    phone: string;
    role?: 'user' | 'admin';
    email?: string;
    passwordHash?: string;
  }): Promise<User> {
    const u = await this.db.user.create({
      data: {
        name: data.name,
        phone: data.phone,
        role: data.role ?? 'user',
        email: data.email,
        passwordHash: data.passwordHash,
      },
    });
    return toUserDto(u);
  }

  async findByPhone(phone: string): Promise<User | null> {
    const u = await this.db.user.findUnique({ where: { phone } });
    return u ? toUserDto(u) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const u = await this.db.user.findUnique({ where: { email: email.toLowerCase() } });
    return u ? toUserDto(u) : null;
  }

  async findById(id: string): Promise<User | null> {
    const u = await this.db.user.findUnique({ where: { id } });
    return u ? toUserDto(u) : null;
  }

  async count(): Promise<number> {
    return this.db.user.count();
  }

  async listPaged(opts: {
    page: number;
    limit: number;
    search?: string;
    sortBy: 'name' | 'created_at' | 'prompt_count';
    sortOrder: 'asc' | 'desc';
  }): Promise<PaginatedResult<User & { promptCount: number; lastActivityAt: Date | null }>> {
    const where: Prisma.UserWhereInput = opts.search
      ? {
          OR: [
            { name: { contains: opts.search, mode: 'insensitive' } },
            { phone: { contains: opts.search } },
            { email: { contains: opts.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [total, users] = await Promise.all([
      this.db.user.count({ where }),
      this.db.user.findMany({
        where,
        include: { prompts: { select: { createdAt: true } } },
        orderBy: opts.sortBy === 'name' ? { name: opts.sortOrder } : { createdAt: opts.sortOrder },
        skip: (opts.page - 1) * opts.limit,
        take: opts.limit,
      }),
    ]);

    let rows = users.map((u) => ({
      ...toUserDto(u),
      promptCount: u.prompts.length,
      lastActivityAt:
        u.prompts.length > 0
          ? u.prompts.reduce(
              (max, p) => (p.createdAt > max ? p.createdAt : max),
              u.prompts[0].createdAt
            )
          : null,
    }));

    if (opts.sortBy === 'prompt_count') {
      rows = rows.sort((a, b) =>
        opts.sortOrder === 'asc' ? a.promptCount - b.promptCount : b.promptCount - a.promptCount
      );
    }

    return {
      items: rows,
      total,
      page: opts.page,
      limit: opts.limit,
      totalPages: Math.max(1, Math.ceil(total / opts.limit)),
    };
  }

  async findByIdWithHistory(
    id: string,
    page: number,
    limit: number
  ): Promise<{ user: User; prompts: PaginatedResult<Prompt> } | null> {
    const u = await this.db.user.findUnique({ where: { id } });
    if (!u) return null;
    const prompts = new PrismaPromptRepository(this.db);
    const history = await prompts.listForUser(id, {
      page,
      limit,
      sort: 'newest',
    });
    return { user: toUserDto(u), prompts: history };
  }
}

export class PrismaCategoryRepository implements ICategoryRepository {
  constructor(private db: Db) {}

  async listWithCounts(): Promise<CategoryDto[]> {
    const cats = await this.db.category.findMany({
      include: {
        subCategories: { orderBy: { createdAt: 'asc' } },
        _count: { select: { prompts: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return cats.map((c) => ({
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
      promptsCount: c._count.prompts,
    }));
  }

  async findById(id: string): Promise<Category | null> {
    const c = await this.db.category.findUnique({ where: { id } });
    return c ? { ...c, subCategories: [] } : null;
  }

  async findSubCategoryById(id: string): Promise<SubCategory | null> {
    const s = await this.db.subCategory.findUnique({ where: { id } });
    return s ?? null;
  }

  async createCategory(data: { name: string; slug: string; description?: string; icon?: string }): Promise<Category> {
    const c = await this.db.category.create({ data });
    return { ...c, subCategories: [] };
  }

  async createSubCategory(data: { name: string; slug: string; categoryId: string }): Promise<SubCategory> {
    return this.db.subCategory.create({ data });
  }

  async deleteCategory(id: string): Promise<void> {
    await this.db.category.delete({ where: { id } });
  }

  async hasPromptsForCategory(id: string): Promise<boolean> {
    const count = await this.db.prompt.count({ where: { categoryId: id } });
    return count > 0;
  }

  async seedIfEmpty(): Promise<void> {
    const { SEED_CATEGORIES } = await import('../seedData');
    for (const cat of SEED_CATEGORIES) {
      await this.db.category.upsert({
        where: { slug: cat.slug },
        update: {},
        create: { name: cat.name, slug: cat.slug, description: cat.description, icon: cat.icon },
      });
      const full = await this.db.category.findUnique({
        where: { slug: cat.slug },
        include: { subCategories: true },
      });
      if (!full) continue;
      for (const sub of cat.subCategories) {
        const exists = full.subCategories.some((s) => s.slug === sub.slug);
        if (!exists) {
          await this.db.subCategory.create({
            data: { name: sub.name, slug: sub.slug, categoryId: full.id },
          });
        }
      }
    }
  }

  async seedAdminIfMissing(): Promise<void> {
    // Handled by prisma seed script
  }

  async seedDemoData(): Promise<void> {
    // Handled by prisma seed script
  }
}

export class PrismaPromptRepository implements IPromptRepository {
  constructor(private db: Db) {}

  private include = { category: true, subCategory: true };

  async create(data: {
    userId: string;
    categoryId: string;
    subCategoryId: string;
    prompt: string;
    response: string;
    difficultyLevel: 'beginner' | 'intermediate' | 'advanced';
    aiProvider: 'openai' | 'mock';
    aiModel: string;
    isFallback: boolean;
    fallbackReason: string | null;
    tokensUsed: number | null;
    latencyMs: number;
  }): Promise<Prompt> {
    const p = await this.db.prompt.create({
      data: {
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
      },
      include: this.include,
    });
    return toPromptDto(p);
  }

  private buildWhere(filters: PromptFilters): Prisma.PromptWhereInput {
    const where: Prisma.PromptWhereInput = {};
    if (filters.userId) where.userId = filters.userId;
    if (filters.categoryId) where.categoryId = filters.categoryId;
    if (filters.subCategoryId) where.subCategoryId = filters.subCategoryId;
    if (filters.isFavorite !== undefined) where.isFavorite = filters.isFavorite;
    if (filters.aiProvider) where.aiProvider = filters.aiProvider;
    if (filters.search) {
      where.OR = [
        { prompt: { contains: filters.search, mode: 'insensitive' } },
        { response: { contains: filters.search, mode: 'insensitive' } },
      ];
    }
    if (filters.dateFrom || filters.dateTo) {
      where.createdAt = {};
      if (filters.dateFrom) where.createdAt.gte = new Date(filters.dateFrom);
      if (filters.dateTo) {
        const to = new Date(filters.dateTo);
        to.setHours(23, 59, 59, 999);
        where.createdAt.lte = to;
      }
    }
    return where;
  }

  private async findPaged(
    filters: PromptFilters
  ): Promise<PaginatedResult<Prompt>> {
    const where = this.buildWhere(filters);
    const orderBy = { createdAt: filters.sort === 'newest' ? ('desc' as const) : ('asc' as const) };
    const [total, rows] = await Promise.all([
      this.db.prompt.count({ where }),
      this.db.prompt.findMany({
        where,
        include: this.include,
        orderBy,
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
    ]);
    return {
      items: rows.map(toPromptDto),
      total,
      page: filters.page,
      limit: filters.limit,
      totalPages: Math.max(1, Math.ceil(total / filters.limit)),
    };
  }

  async listForUser(userId: string, filters: PromptFilters): Promise<PaginatedResult<Prompt>> {
    return this.findPaged({ ...filters, userId });
  }

  async listAll(filters: PromptFilters): Promise<PaginatedResult<Prompt>> {
    return this.findPaged(filters);
  }

  async findById(id: string): Promise<Prompt | null> {
    const p = await this.db.prompt.findUnique({ where: { id }, include: this.include });
    return p ? toPromptDto(p) : null;
  }

  async setFavorite(id: string, isFavorite: boolean): Promise<Prompt | null> {
    try {
      const p = await this.db.prompt.update({
        where: { id },
        data: { isFavorite },
        include: this.include,
      });
      return toPromptDto(p);
    } catch {
      return null;
    }
  }

  async remove(id: string): Promise<boolean> {
    try {
      await this.db.prompt.delete({ where: { id } });
      return true;
    } catch {
      return false;
    }
  }

  async count(): Promise<number> {
    return this.db.prompt.count();
  }

  async userStats(userId: string): Promise<{
    totalLessons: number;
    favoriteCount: number;
    lessonsThisWeek: number;
  }> {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [totalLessons, favoriteCount, lessonsThisWeek] = await Promise.all([
      this.db.prompt.count({ where: { userId } }),
      this.db.prompt.count({ where: { userId, isFavorite: true } }),
      this.db.prompt.count({ where: { userId, createdAt: { gte: weekAgo } } }),
    ]);
    return { totalLessons, favoriteCount, lessonsThisWeek };
  }

  async topCategoryForUser(userId: string): Promise<string | null> {
    const rows = await this.db.prompt.groupBy({
      by: ['categoryId'],
      where: { userId },
      _count: { categoryId: true },
      orderBy: { _count: { categoryId: 'desc' } },
      take: 1,
    });
    if (!rows.length) return null;
    const cat = await this.db.category.findUnique({ where: { id: rows[0].categoryId } });
    return cat?.name ?? null;
  }
}
