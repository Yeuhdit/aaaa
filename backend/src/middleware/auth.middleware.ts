import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env';
import { ForbiddenError, UnauthorizedError } from '../utils/AppError';

export interface JwtPayload {
  sub: string;
  role: 'user' | 'admin';
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(new UnauthorizedError('נדרש אימות. התחברו כדי להמשיך.'));
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = jwt.verify(token, getEnv().JWT_SECRET) as JwtPayload;
    if (!payload?.sub) throw new Error('invalid payload');
    req.user = { sub: payload.sub, role: payload.role };
    next();
  } catch {
    next(new UnauthorizedError('האימות נכשל או שהמפתח פג תוקף. התחברו מחדש.'));
  }
}

export function requireRole(role: 'admin') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    requireAuth(req, _res, (err?: unknown) => {
      if (err) {
        next(err);
        return;
      }
      if (req.user?.role !== role) {
        next(new ForbiddenError('הגישה מותרת למנהלי מערכת בלבד'));
        return;
      }
      next();
    });
  };
}
