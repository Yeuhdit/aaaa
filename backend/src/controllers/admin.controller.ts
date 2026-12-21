import { Request, Response, NextFunction } from 'express';
import { AdminService } from '../services/admin.service';
import { ICategoryRepository, IPromptRepository, IUserRepository } from '../repositories/interfaces';
import { usersQuerySchema, adminPromptsQuerySchema, userIdParamSchema, userDetailQuerySchema } from '../validators/admin.validator';

export function adminControllerFactory(
  users: IUserRepository,
  prompts: IPromptRepository,
  categories: ICategoryRepository
) {
  const svc = new AdminService(users, prompts, categories);

  return {
    async overview(_req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const data = await svc.overview();
        res.json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },

    async users(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const q = usersQuerySchema.parse(req.query);
        const result = await svc.listUsers({
          page: q.page,
          limit: q.limit,
          search: q.search,
          sortBy: q.sortBy,
          sortOrder: q.sortOrder,
        });
        res.json({
          success: true,
          data: result.items.map((u) => ({
            id: u.id,
            name: u.name,
            phone: u.phone,
            email: u.email,
            role: u.role,
            createdAt: u.createdAt.toISOString(),
            promptCount: u.promptCount,
            lastActivityAt: u.lastActivityAt ? u.lastActivityAt.toISOString() : null,
          })),
          meta: {
            page: result.page,
            limit: result.limit,
            total: result.total,
            totalPages: result.totalPages,
          },
        });
      } catch (err) {
        next(err);
      }
    },

    async userDetail(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const { id } = userIdParamSchema.parse(req.params);
        const q = userDetailQuerySchema.parse(req.query);
        const result = await svc.userDetail(id, q.page, q.limit);
        res.json({
          success: true,
          data: {
            user: {
              id: result.user.id,
              name: result.user.name,
              phone: result.user.phone,
              email: result.user.email,
              role: result.user.role,
              createdAt: result.user.createdAt.toISOString(),
            },
            prompts: result.prompts.items.map((p) => ({
              id: p.id,
              prompt: p.prompt,
              response: p.response,
              difficultyLevel: p.difficultyLevel,
              aiProvider: p.aiProvider,
              createdAt: p.createdAt.toISOString(),
            })),
          },
          meta: {
            page: result.prompts.page,
            limit: result.prompts.limit,
            total: result.prompts.total,
            totalPages: result.prompts.totalPages,
          },
        });
      } catch (err) {
        next(err);
      }
    },

    async prompts(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const q = adminPromptsQuerySchema.parse(req.query);
        const result = await svc.listPrompts({
          page: q.page,
          limit: q.limit,
          search: q.search,
          userId: q.user_id,
          categoryId: q.category_id,
          subCategoryId: q.sub_category_id,
          aiProvider: q.ai_provider,
          dateFrom: q.dateFrom,
          dateTo: q.dateTo,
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

    async exportCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const q = adminPromptsQuerySchema.parse(req.query);
        const csv = await svc.exportPromptsCsv({
          page: 1,
          limit: 1000,
          search: q.search,
          userId: q.user_id,
          categoryId: q.category_id,
          subCategoryId: q.sub_category_id,
          aiProvider: q.ai_provider,
          dateFrom: q.dateFrom,
          dateTo: q.dateTo,
          sort: q.sort,
        });
        const filename = `prompts-export-${new Date().toISOString().slice(0, 10)}.csv`;
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(csv);
      } catch (err) {
        next(err);
      }
    },
  };
}
