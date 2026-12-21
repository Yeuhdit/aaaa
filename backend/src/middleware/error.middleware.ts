import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

export function errorMiddleware(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (res.headersSent) {
    return;
  }

  // Prisma known errors -> mapped Hebrew messages
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        success: false,
        error: { code: 'CONFLICT', message: 'הרשומה כבר קיימת במערכת', requestId: req.requestId },
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'הרשומה המבוקשת לא נמצאה', requestId: req.requestId },
      });
      return;
    }
    if (err.code === 'P2003') {
      res.status(409).json({
        success: false,
        error: {
          code: 'CONFLICT',
          message: 'לא ניתן לבצע את הפעולה עקב רשומות המקושרות אליה',
          requestId: req.requestId,
        },
      });
      return;
    }
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
        requestId: req.requestId,
      },
    });
    return;
  }

  logger.error('unhandled_error', {
    message: err instanceof Error ? err.message : String(err),
    path: req.originalUrl,
    requestId: req.requestId,
  });

  const isProd = process.env.NODE_ENV === 'production';
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'שגיאת שרת בלתי צפויה. נסו שוב מאוחר יותר.',
      ...(isProd ? {} : { details: err instanceof Error ? err.message : String(err) }),
      requestId: req.requestId,
    },
  });
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'כתובת ה-API המבוקשת לא נמצאה',
      requestId: req.requestId,
    },
  });
}
