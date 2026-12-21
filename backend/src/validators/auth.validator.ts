import { z } from 'zod';
import { normalizeIsraeliPhone } from '../utils/phone';

const hebrewPhoneError = 'מספר טלפון לא תקין. יש להזין מספר ישראלי תקין, לדוגמה: 050-0000001';

export const phoneSchema = z
  .string({ required_error: 'נדרש מספר טלפון' })
  .min(1, 'נדרש מספר טלפון')
  .transform((val) => normalizeIsraeliPhone(val))
  .refine((val): val is string => val !== null, { message: hebrewPhoneError });

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'נדרש שם מלא' })
    .trim()
    .min(2, 'השם חייב להכיל לפחות 2 תווים')
    .max(60, 'השם ארוך מדי (מקסימום 60 תווים)'),
  phone: phoneSchema,
});

export const loginSchema = z.object({
  phone: phoneSchema,
});

export const adminLoginSchema = z.object({
  email: z
    .string({ required_error: 'נדרש אימייל' })
    .trim()
    .email('כתובת אימייל לא תקינה')
    .max(120, 'כתובת האימייל ארוכה מדי'),
  password: z
    .string({ required_error: 'נדרש סיסמה' })
    .min(1, 'נדרש סיסמה')
    .max(128, 'הסיסמה ארוכה מדי'),
});
