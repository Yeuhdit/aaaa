import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { BadRequestError } from '../utils/AppError';

type Source = 'body' | 'query' | 'params';

function hebrewFieldErrors(err: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || '_';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function validate(source: Source, schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      next(new BadRequestError('נתונים שנשלחו אינם תקינים', hebrewFieldErrors(result.error)));
      return;
    }
    if (source === 'query') {
      // Express 5 / TS: replace query object with parsed & transformed value
      Object.defineProperty(req, 'query', {
        value: result.data,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    } else {
      (req as Record<Source, unknown>)[source] = result.data;
    }
    next();
  };
}
