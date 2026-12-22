import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  STORAGE_DRIVER: z.enum(['postgres', 'memory']).optional(),
  DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().default('dev-only-insecure-secret-change-me'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  OPENAI_TIMEOUT_MS: z.coerce.number().int().positive().default(20000),
  ADMIN_EMAIL: z.string().optional(),
  ADMIN_PASSWORD: z.string().optional(),
  ADMIN_NAME: z.string().optional(),
  ADMIN_PHONE: z.string().optional(),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
});

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | null = null;

export function loadEnv(): Env {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  require('dotenv').config();
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    // Fail fast on invalid configuration
    const issues = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  cachedEnv = parsed.data;
  if (cachedEnv.NODE_ENV === 'production' && !cachedEnv.DATABASE_URL) {
    throw new Error('DATABASE_URL is required when NODE_ENV=production');
  }
  return cachedEnv;
}

export function getEnv(): Env {
  if (!cachedEnv) return loadEnv();
  // Re-read on demand so test-driven env changes (e.g. OPENAI_API_KEY) are visible
  cachedEnv = envSchema.parse(process.env) as Env;
  return cachedEnv;
}
