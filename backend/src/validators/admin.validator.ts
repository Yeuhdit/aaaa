import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const usersQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(120).optional(),
  sortBy: z.enum(['name', 'created_at', 'prompt_count']).default('created_at'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const adminPromptsQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(120).optional(),
  user_id: z.string().regex(/^[0-9a-fA-F-]{8,36}$/, 'מזהה משתמש לא תקין').optional(),
  category_id: z.string().regex(/^[0-9a-fA-F-]{8,36}$/, 'מזהה קטגוריה לא תקין').optional(),
  sub_category_id: z.string().regex(/^[0-9a-fA-F-]{8,36}$/, 'מזהה תת-קטגוריה לא תקין').optional(),
  ai_provider: z.enum(['openai', 'mock']).optional(),
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'תאריך התחלה לא תקין (YYYY-MM-DD)').optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'תאריך סיום לא תקין (YYYY-MM-DD)').optional(),
  sort: z.enum(['newest', 'oldest']).default('newest'),
});

export const userIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F-]{8,36}$/, 'מזהה משתמש לא תקין'),
});

export const userDetailQuerySchema = paginationSchema;
