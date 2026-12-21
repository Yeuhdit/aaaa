import { Router } from 'express';
import { adminControllerFactory } from '../controllers/admin.controller';
import { ICategoryRepository, IPromptRepository, IUserRepository } from '../repositories/interfaces';
import { requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { usersQuerySchema, adminPromptsQuerySchema, userIdParamSchema, userDetailQuerySchema } from '../validators/admin.validator';

export function adminRoutes(
  users: IUserRepository,
  prompts: IPromptRepository,
  categories: ICategoryRepository
): Router {
  const router = Router();
  const ctrl = adminControllerFactory(users, prompts, categories);

  router.get('/overview', requireRole('admin'), ctrl.overview);
  router.get('/users', requireRole('admin'), validate('query', usersQuerySchema), ctrl.users);
  router.get(
    '/users/:id',
    requireRole('admin'),
    validate('params', userIdParamSchema),
    validate('query', userDetailQuerySchema),
    ctrl.userDetail
  );
  router.get('/prompts', requireRole('admin'), validate('query', adminPromptsQuerySchema), ctrl.prompts);
  router.get('/export/prompts', requireRole('admin'), validate('query', adminPromptsQuerySchema), ctrl.exportCsv);

  return router;
}
