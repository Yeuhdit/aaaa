import { Request, Response, NextFunction } from 'express';
import { PromptService } from '../services/prompt.service';
import { ICategoryRepository, IPromptRepository } from '../repositories/interfaces';
import { AIService } from '../services/ai/ai.service';
import { CategoryService } from '../services/category.service';
import { createPromptSchema, historyQuerySchema, favoritePatchSchema, } from '../validators/prompt.validator';
import { idParamSchema } from '../validators/category.validator';
import { UnauthorizedError } from '../utils/AppError';

export function promptControllerFactory(prompts: IPromptRepository, categories: ICategoryRepository) {
  const svc = new PromptService(prompts, categories, new AIService(), new CategoryService(categories));

  function auth(req: Request): string {
    if (!req.user) throw new UnauthorizedError('נדרש אימות');
    return req.user.sub;
  }

  return {
    async create(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const userId = auth(req);
        const body = createPromptSchema.parse(req.body);
        const data = await svc.createLesson(userId, {
          categoryId: body.category_id,
          subCategoryId: body.sub_category_id,
          prompt: body.prompt,
          difficultyLevel: body.difficulty_level,
        });
        res.status(201).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },

    async history(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const userId = auth(req);
        const q = historyQuerySchema.parse(req.query);
        const result = await svc.history(userId, {
          page: q.page,
          limit: q.limit,
          search: q.search,
          categoryId: q.category_id,
          subCategoryId: q.sub_category_id,
          isFavorite: q.is_favorite,
          sort: q.sort,
        });
        res.json({
          success: true,
          data: result.items,
          meta: {
            page: result.meta.page,
            limit: result.meta.limit,
            total: result.meta.total,
            totalPages: result.meta.totalPages,
          },
        });
      } catch (err) {
        next(err);
      }
    },

    async stats(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const userId = auth(req);
        const data = await svc.stats(userId);
        res.json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },

    async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const userId = auth(req);
        const { id } = idParamSchema.parse(req.params);
        const role = req.user?.role ?? 'user';
        const data = await svc.getById(id, userId, role);
        res.json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },

    async toggleFavorite(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const userId = auth(req);
        const { id } = idParamSchema.parse(req.params);
        const data = await svc.toggleFavorite(id, userId);
        res.json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },

    async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const userId = auth(req);
        const { id } = idParamSchema.parse(req.params);
        await svc.remove(id, userId);
        res.json({ success: true, data: { deleted: true } });
      } catch (err) {
        next(err);
      }
    },
  };
}
