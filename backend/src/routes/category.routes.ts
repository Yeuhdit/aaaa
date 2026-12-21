import { Router } from 'express';
import { categoryControllerFactory } from '../controllers/category.controller';
import { ICategoryRepository } from '../repositories/interfaces';
import { requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createCategorySchema, createSubCategorySchema, idParamSchema } from '../validators/category.validator';

export function categoryRoutes(categories: ICategoryRepository): Router {
  const router = Router();
  const ctrl = categoryControllerFactory(categories);

  router.get('/', ctrl.list);
  router.get('/:id/sub-categories', validate('params', idParamSchema), ctrl.subCategories);
  router.post('/', requireRole('admin'), validate('body', createCategorySchema), ctrl.createCategory);
  router.post(
    '/:id/sub-categories',
    requireRole('admin'),
    validate('params', idParamSchema),
    validate('body', createSubCategorySchema),
    ctrl.createSubCategory
  );
  router.delete('/:id', requireRole('admin'), validate('params', idParamSchema), ctrl.deleteCategory);

  return router;
}
