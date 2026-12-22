import supertest from 'supertest';
import { Express } from 'express';
import { createMemoryRepositories, type Repositories } from '../src/repositories';
import { createApp } from '../src/app';
import { setResolvedDriver } from '../src/config/database';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-for-vitest-only';
process.env.OPENAI_API_KEY = '';
process.env.OPENAI_MODEL = 'gpt-4o-mini';
process.env.OPENAI_TIMEOUT_MS = '3000';
delete process.env.DATABASE_URL;

export interface TestApp {
  app: Express;
  repos: Repositories;
  request: () => supertest.SuperTest<supertest.Test>;
}

export async function createTestApp(): Promise<TestApp> {
  setResolvedDriver('memory');
  const repos = await createMemoryRepositories();
  await repos.seed(undefined); // categories + demo learner, no admin
  const app = createApp(repos);
  return {
    app,
    repos,
    request: () => supertest(app),
  };
}

export const DEMO_PHONE = '0500000001';
export type { Response } from 'supertest';
