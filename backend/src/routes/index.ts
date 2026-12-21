import { Router } from 'express';
import { Repositories } from '../repositories';
import { authRoutes } from './auth.routes';
import { categoryRoutes } from './category.routes';
import { promptRoutes } from './prompt.routes';
import { adminRoutes } from './admin.routes';
import healthRoutes from './health.routes';

export function buildApiRouter(repos: Repositories): Router {
  const router = Router();

  router.use('/', healthRoutes);
  router.use('/auth', authRoutes(repos.users));
  router.use('/categories', categoryRoutes(repos.categories));
  router.use('/prompts', promptRoutes(repos.prompts, repos.categories));
  router.use('/admin', adminRoutes(repos.users, repos.prompts, repos.categories));

  return router;
}
