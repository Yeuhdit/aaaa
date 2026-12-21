import rateLimit from 'express-rate-limit';
import { getEnv } from '../config/env';

const isTest = process.env.NODE_ENV === 'test';

function baseLimiter(max: number, message: string) {
  return rateLimit({
    windowMs: getEnv().RATE_LIMIT_WINDOW_MS,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: { code: 'TOO_MANY_REQUESTS', message } },
    skip: () => isTest,
  });
}

/** Stricter limit for auth endpoints (brute-force protection). */
export const authRateLimiter = baseLimiter(20, 'יותר מדי ניסיונות התחברות. נסו שוב מאוחר יותר.');

/** Strict limit for AI lesson generation (expensive operation). */
export const aiRateLimiter = baseLimiter(30, 'יותר מדי בקשות ליצירת שיעורים. נסו שוב בעוד רגע.');

/** General API limit. */
export const apiRateLimiter = baseLimiter(getEnv().RATE_LIMIT_MAX, 'יותר מדי בקשות. נסו שוב מאוחר יותר.');
