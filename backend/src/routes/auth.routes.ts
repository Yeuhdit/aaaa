import { Router } from 'express';
import { authControllerFactory } from '../controllers/auth.controller';
import { IUserRepository } from '../repositories/interfaces';
import { requireAuth } from '../middleware/auth.middleware';
import { authRateLimiter } from '../middleware/rateLimit.middleware';

export function authRoutes(users: IUserRepository): Router {
  const router = Router();
  const ctrl = authControllerFactory(users);

  router.post('/register', authRateLimiter, ctrl.register);
  router.post('/login', authRateLimiter, ctrl.login);
  router.post('/admin/login', authRateLimiter, ctrl.adminLogin);
  router.get('/me', requireAuth, ctrl.me);

  return router;
}
