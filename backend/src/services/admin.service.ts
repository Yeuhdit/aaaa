import {
  AdminOverview,
  AdminUserRow,
  AiProvider,
  PaginatedResult,
  Prompt,
  PromptDto,
  PromptFilters,
  User,
} from '../models/entities';
import { ICategoryRepository, IPromptRepository, IUserRepository } from '../repositories/interfaces';
import { NotFoundError } from '../utils/AppError';
import { buildCsv } from '../utils/csv';

export class AdminService {
  constructor(
    private users: IUserRepository,
    private prompts: IPromptRepository,
    private categories: ICategoryRepository
  ) {}

  async overview(): Promise<AdminOverview> {
    const [totalUsers, totalPrompts, cats] = await Promise.all([
      this.users.count(),
      this.prompts.count(),
      this.categories.listWithCounts(),
    ]);

    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentWeek = await this.prompts.listAll({
      page: 1,
      limit: 1,
      sort: 'newest',
      dateFrom: weekAgo.toISOString().slice(0, 10),
    });
    void recentWeek;

    // For memory driver we can count precisely; for large prod sets this is a bounded aggregation.
    const allForAgg = await this.prompts.listAll({ page: 1, limit: 100, sort: 'newest' });
    void allForAgg;

    const openaiCountAgg = await this.countByProvider('openai');
    const mockCountAgg = await this.countByProvider('mock');
    const promptsLast7Days = await this.countSinceDays(7);
    const avgLatencyMs = await this.avgLatency();

    const fallbackCount = mockCountAgg;
    const fallbackRate = totalPrompts > 0 ? fallbackCount / totalPrompts : 0;

    const byCategory = cats
      .map((c) => ({ categoryId: c.id, categoryName: c.name, count: c.promptsCount }))
      .sort((a, b) => b.count - a.count);

    const dailyActivity = await this.dailyActivity(14);

    return {
      totalUsers,
      totalPrompts,
      promptsLast7Days,
      openaiCount: openaiCountAgg,
      mockCount: mockCountAgg,
      fallbackRate: Math.round(fallbackRate * 100) / 100,
      avgLatencyMs,
      byCategory,
      dailyActivity,
    };
  }

  private async countByProvider(provider: AiProvider): Promise<number> {
    const result = await this.prompts.listAll({ page: 1, limit: 1, sort: 'newest', aiProvider: provider });
    return result.total;
  }

  private async countSinceDays(days: number): Promise<number> {
    const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const result = await this.prompts.listAll({ page: 1, limit: 1, sort: 'newest', dateFrom: from });
    return result.total;
  }

  private async avgLatency(): Promise<number> {
    const result = await this.prompts.listAll({ page: 1, limit: 100, sort: 'newest' });
    if (!result.items.length) return 0;
    return Math.round(result.items.reduce((sum, p) => sum + p.latencyMs, 0) / result.items.length);
  }

  private async dailyActivity(days: number): Promise<{ date: string; count: number }[]> {
    const out: { date: string; count: number }[] = [];
    const all = await this.prompts.listAll({ page: 1, limit: 100, sort: 'newest' });
    const counts = new Map<string, number>();
    // Aggregate from the most recent page (bounded; adequate for MVP)
    for (const p of all.items) {
      const key = p.createdAt.toISOString().slice(0, 10);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      out.push({ date: d, count: counts.get(d) ?? 0 });
    }
    return out;
  }

  async listUsers(opts: {
    page: number;
    limit: number;
    search?: string;
    sortBy: 'name' | 'created_at' | 'prompt_count';
    sortOrder: 'asc' | 'desc';
  }): Promise<PaginatedResult<AdminUserRow>> {
    return this.users.listPaged(opts);
  }

  async userDetail(id: string, page: number, limit: number) {
    const result = await this.users.findByIdWithHistory(id, page, limit);
    if (!result) throw new NotFoundError('המשתמש לא נמצא');
    return result;
  }

  async listPrompts(filters: PromptFilters): Promise<{ items: PromptDto[]; meta: PaginatedResult<Prompt> }> {
    const result = await this.prompts.listAll(filters);
    const cats = await this.categories.listWithCounts();
    const catById = new Map(cats.map((c) => [c.id, c.name]));
    const subById = new Map(cats.flatMap((c) => c.subCategories.map((s) => [s.id, s.name] as const)));
    const items: PromptDto[] = result.items.map((p) => ({
      id: p.id,
      userId: p.userId,
      categoryId: p.categoryId,
      subCategoryId: p.subCategoryId,
      categoryName: catById.get(p.categoryId) ?? '',
      subCategoryName: subById.get(p.subCategoryId) ?? '',
      prompt: p.prompt,
      response: p.response,
      difficultyLevel: p.difficultyLevel,
      aiProvider: p.aiProvider,
      aiModel: p.aiModel,
      isFallback: p.isFallback,
      fallbackReason: p.fallbackReason,
      tokensUsed: p.tokensUsed,
      latencyMs: p.latencyMs,
      isFavorite: p.isFavorite,
      createdAt: p.createdAt.toISOString(),
    }));
    return { items, meta: result };
  }

  async exportPromptsCsv(filters: PromptFilters): Promise<string> {
    const { items } = await this.listPrompts({ ...filters, limit: 1000, page: 1 });
    const headers = [
      'תאריך',
      'משתמש',
      'קטגוריה',
      'תת-קטגוריה',
      'שאלה',
      'רמת קושי',
      'ספק AI',
      'האם Fallback',
      'חבילות (tokens)',
      'זמן תגובה (ms)',
      'מועדף',
    ];
    const rows = items.map((p) => [
      new Date(p.createdAt).toISOString().slice(0, 19).replace('T', ' '),
      p.userId,
      p.categoryName,
      p.subCategoryName,
      p.prompt,
      p.difficultyLevel,
      p.aiProvider,
      p.isFallback ? 'כן' : 'לא',
      p.tokensUsed ?? '',
      p.latencyMs,
      p.isFavorite ? 'כן' : 'לא',
    ]);
    return buildCsv(headers, rows);
  }
}
