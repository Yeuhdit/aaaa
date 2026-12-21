import { z } from 'zod';

const difficultyEnum = z.enum(['beginner', 'intermediate', 'advanced'], {
  errorMap: () => ({ message: 'רמת קושי לא תקינה' }),
});

export const createPromptSchema = z.object({
  category_id: z
    .string({ required_error: 'נדרשת בחירת קטגוריה' })
    .regex(/^[0-9a-fA-F-]{8,36}$/, 'מזהה קטגוריה לא תקין'),
  sub_category_id: z
    .string({ required_error: 'נדרשת בחירת תת-קטגוריה' })
    .regex(/^[0-9a-fA-F-]{8,36}$/, 'מזהה תת-קטגוריה לא תקין'),
  prompt: z
    .string({ required_error: 'נדרש תיאור השיעור' })
    .trim()
    .min(3, 'השאלה חייבת להכיל לפחות 3 תווים')
    .max(2000, 'השאלה ארוכה מדי (מקסימום 2000 תווים)'),
  difficulty_level: difficultyEnum.default('beginner'),
});

export const historyQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(120).optional(),
  category_id: z.string().regex(/^[0-9a-fA-F-]{8,36}$/, 'מזהה קטגוריה לא תקין').optional(),
  sub_category_id: z.string().regex(/^[0-9a-fA-F-]{8,36}$/, 'מזהה תת-קטגוריה לא תקין').optional(),
  is_favorite: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  sort: z.enum(['newest', 'oldest']).default('newest'),
});

export const favoritePatchSchema = z.object({
  is_favorite: z.boolean({ required_error: 'נדרש ערך is_favorite' }),
});
