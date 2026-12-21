import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z
    .string({ required_error: 'נדרש שם קטגוריה' })
    .trim()
    .min(2, 'שם הקטגוריה חייב להכיל לפחות 2 תווים')
    .max(80, 'שם הקטגוריה ארוך מדי (מקסימום 80 תווים)'),
  description: z.string().trim().max(300, 'התיאור ארוך מדי').optional(),
  icon: z.string().trim().max(8, 'האייקון ארוך מדי').optional(),
});

export const createSubCategorySchema = z.object({
  name: z
    .string({ required_error: 'נדרש שם תת-קטגוריה' })
    .trim()
    .min(2, 'שם תת-הקטגוריה חייב להכיל לפחות 2 תווים')
    .max(80, 'שם תת-הקטגוריה ארוך מדי'),
});

export const idParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F-]{8,36}$/, 'מזהה לא תקין'),
});
