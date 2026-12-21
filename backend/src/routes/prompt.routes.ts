import { Router } from 'express';
import { promptControllerFactory } from '../controllers/prompt.controller';
import { ICategoryRepository, IPromptRepository } from '../repositories/interfaces';
import { requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createPromptSchema, historyQuerySchema } from '../validators/prompt.validator';
import { idParamSchema } from '../validators/category.validator';
import { aiRateLimiter } from '../middleware/rateLimit.middleware';

export function promptRoutes(prompts: IPromptRepository, categories: ICategoryRepository): Router {
  const router = Router();
  const ctrl = promptControllerFactory(prompts, categories);

  router.post('/', requireAuth, aiRateLimiter, validate('body', createPromptSchema), ctrl.create);
  router.get('/history', requireAuth, validate('query', historyQuerySchema), ctrl.history);
  router.get('/stats', requireAuth, ctrl.stats);
  router.get('/:id', requireAuth, validate('params', idParamSchema), ctrl.getById);
  router.patch('/:id/favorite', requireAuth, validate('params', idParamSchema), ctrl.toggleFavorite);
  router.delete('/:id', requireAuth, validate('params', idParamSchema), ctrl.remove);

  return router;
}
