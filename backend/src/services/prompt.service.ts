import {
  PaginatedResult,
  Prompt,
  PromptDto,
  PromptFilters,
  UserStatsDto,
} from '../models/entities';
import { ICategoryRepository, IPromptRepository } from '../repositories/interfaces';
import { ForbiddenError, NotFoundError } from '../utils/AppError';
import { AIService } from './ai/ai.service';
import { CategoryService } from './category.service';

function toDto(p: Prompt, catName: string, subName: string): PromptDto {
  return {
    id: p.id,
    userId: p.userId,
    categoryId: p.categoryId,
    subCategoryId: p.subCategoryId,
    categoryName: catName,
    subCategoryName: subName,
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
  };
}

export class PromptService {
  constructor(
    private prompts: IPromptRepository,
    private categories: ICategoryRepository,
    private aiService: AIService,
    private categoryService: CategoryService
  ) {}

  async createLesson(
    userId: string,
    data: { categoryId: string; subCategoryId: string; prompt: string; difficultyLevel: Prompt['difficultyLevel'] }
  ): Promise<PromptDto> {
    const { categoryName, subCategoryName } = await this.categoryService.validatePair(data.categoryId, data.subCategoryId);
    const result = await this.aiService.generateLesson({
      categoryName,
      subCategoryName,
      difficultyLevel: data.difficultyLevel,
      prompt: data.prompt,
    });
    const created = await this.prompts.create({
      userId,
      categoryId: data.categoryId,
      subCategoryId: data.subCategoryId,
      prompt: data.prompt,
      response: result.content,
      difficultyLevel: data.difficultyLevel,
      aiProvider: result.meta.aiProvider,
      aiModel: result.meta.aiModel,
      isFallback: result.meta.isFallback,
      fallbackReason: result.meta.fallbackReason,
      tokensUsed: result.meta.tokensUsed,
      latencyMs: result.meta.latencyMs,
    });
    return toDto(created, categoryName, subCategoryName);
  }

  async history(userId: string, filters: PromptFilters): Promise<{ items: PromptDto[]; meta: PaginatedResult<Prompt> }> {
    const result = await this.prompts.listForUser(userId, filters);
    const items = await this.enrich(result.items);
    return { items, meta: result };
  }

  private async enrich(items: Prompt[]): Promise<PromptDto[]> {
    const cats = await this.categories.listWithCounts();
    const catById = new Map(cats.map((c) => [c.id, c.name]));
    const subById = new Map(cats.flatMap((c) => c.subCategories.map((s) => [s.id, s.name] as const)));
    return items.map((p) => toDto(p, catById.get(p.categoryId) ?? '', subById.get(p.subCategoryId) ?? ''));
  }

  async getById(id: string, requesterId: string, requesterRole: 'user' | 'admin'): Promise<PromptDto> {
    const p = await this.prompts.findById(id);
    if (!p) throw new NotFoundError('השיעור המבוקש לא נמצא');
    if (p.userId !== requesterId && requesterRole !== 'admin') {
      throw new ForbiddenError('אין הרשאה לצפות בשיעור זה');
    }
    return (await this.enrich([p]))[0];
  }

  async toggleFavorite(id: string, userId: string): Promise<PromptDto> {
    const p = await this.prompts.findById(id);
    if (!p) throw new NotFoundError('השיעור המבוקש לא נמצא');
    if (p.userId !== userId) throw new ForbiddenError('אין הרשאה לעדכן שיעור זה');
    const updated = await this.prompts.setFavorite(id, !p.isFavorite);
    if (!updated) throw new NotFoundError('השיעור המבוקש לא נמצא');
    return (await this.enrich([updated]))[0];
  }

  async remove(id: string, userId: string): Promise<void> {
    const p = await this.prompts.findById(id);
    if (!p) throw new NotFoundError('השיעור המבוקש לא נמצא');
    if (p.userId !== userId) throw new ForbiddenError('אין הרשאה למחוק שיעור זה');
    await this.prompts.remove(id);
  }

  async stats(userId: string): Promise<UserStatsDto> {
    const [s, topCategory] = await Promise.all([
      this.prompts.userStats(userId),
      this.prompts.topCategoryForUser(userId),
    ]);
    return { ...s, topCategory };
  }

  async listAll(filters: PromptFilters): Promise<{ items: PromptDto[]; meta: PaginatedResult<Prompt> }> {
    const result = await this.prompts.listAll(filters);
    const items = await this.enrich(result.items);
    return { items, meta: result };
  }
}
