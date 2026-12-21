import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { IUserRepository } from '../repositories/interfaces';
import { registerSchema, loginSchema, adminLoginSchema } from '../validators/auth.validator';
import { UnauthorizedError } from '../utils/AppError';

function service(users: IUserRepository): AuthService {
  return new AuthService(users);
}

export function authControllerFactory(users: IUserRepository) {
  return {
    async register(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const data = registerSchema.parse(req.body);
        const result = await service(users).register(data.name, data.phone);
        res.status(201).json({ success: true, data: result });
      } catch (err) {
        next(err);
      }
    },

    async login(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const data = loginSchema.parse(req.body);
        const result = await service(users).login(data.phone);
        res.json({ success: true, data: result });
      } catch (err) {
        next(err);
      }
    },

    async adminLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const data = adminLoginSchema.parse(req.body);
        const result = await service(users).adminLogin(data.email, data.password);
        res.json({ success: true, data: result });
      } catch (err) {
        next(err);
      }
    },

    async me(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        if (!req.user) throw new UnauthorizedError('נדרש אימות');
        const user = await users.findById(req.user.sub);
        if (!user) {
          throw new UnauthorizedError('המשתמש לא נמצא');
        }
        res.json({
          success: true,
          data: {
            id: user.id,
            name: user.name,
            phone: user.phone,
            role: user.role,
            email: user.email,
            createdAt: user.createdAt.toISOString(),
          },
        });
      } catch (err) {
        next(err);
      }
    },
  };
}
