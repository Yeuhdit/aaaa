import { Request, Response, NextFunction } from 'express';
import { CategoryService } from '../services/category.service';
import { ICategoryRepository } from '../repositories/interfaces';
import { createCategorySchema, createSubCategorySchema, idParamSchema } from '../validators/category.validator';

export function categoryControllerFactory(categories: ICategoryRepository) {
  const svc = new CategoryService(categories);

  return {
    async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const data = await svc.list();
        res.json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },

    async subCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const { id } = idParamSchema.parse(req.params);
        const data = await svc.subCategoriesForCategory(id);
        res.json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },

    async createCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const body = createCategorySchema.parse(req.body);
        const data = await svc.createCategory(body);
        res.status(201).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },

    async createSubCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const { id } = idParamSchema.parse(req.params);
        const body = createSubCategorySchema.parse(req.body);
        const data = await svc.createSubCategory(id, body.name);
        res.status(201).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },

    async deleteCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const { id } = idParamSchema.parse(req.params);
        await svc.deleteCategory(id);
        res.json({ success: true, data: { deleted: true } });
      } catch (err) {
        next(err);
      }
    },
  };
}
