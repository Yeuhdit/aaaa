import { describe, it, expect, beforeAll } from 'vitest';
import { createTestApp, DEMO_PHONE } from './helpers/testApp';
import bcrypt from 'bcryptjs';

let ctx: Awaited<ReturnType<typeof createTestApp>>;

beforeAll(async () => {
  ctx = await createTestApp();
  await ctx.repos.users.create({
    name: 'מנהל אדמין',
    phone: '0552222222',
    role: 'admin',
    email: 'admin2@test.local',
    passwordHash: await bcrypt.hash('Adm1nPass!', 4),
  });
  const login = await ctx.request()
    .post('/api/v1/auth/admin/login')
    .send({ email: 'admin2@test.local', password: 'Adm1nPass!' });
  adminToken = login.body.data.token;
});

let adminToken: string;

function authed(req: import('supertest').Test) {
  return req.set('Authorization', `Bearer ${adminToken}`);
}

describe('Admin dashboard', () => {
  it('returns overview KPIs, categories and 14-day activity', async () => {
    const res = await authed(ctx.request()).get('/api/v1/admin/overview');
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.totalUsers).toBeGreaterThan(0);
    expect(d.totalPrompts).toBeGreaterThan(0);
    expect(d.byCategory.length).toBeGreaterThan(0);
    expect(d.dailyActivity.length).toBe(14);
  });

  it('paginates and searches users', async () => {
    const page = await authed(ctx.request()).get('/api/v1/admin/users?page=1&limit=1');
    expect(page.status).toBe(200);
    expect(page.body.meta.limit).toBe(1);
    const search = await authed(ctx.request()).get('/api/v1/admin/users?search=' + encodeURIComponent('ישראל'));
    expect(search.body.data.length).toBeGreaterThan(0);
    expect(search.body.data[0].name).toContain('ישראל');
  });

  it('sorts users by prompt_count desc', async () => {
    const res = await authed(ctx.request()).get('/api/v1/admin/users?sortBy=prompt_count&sortOrder=desc');
    const counts: number[] = res.body.data.map((u: { promptCount: number }) => u.promptCount);
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i - 1]).toBeGreaterThanOrEqual(counts[i]);
    }
  });

  it('returns user detail with lesson history', async () => {
    const users = await authed(ctx.request()).get('/api/v1/admin/users?search=' + encodeURIComponent('0500000001'));
    const demoUser = users.body.data[0];
    const res = await authed(ctx.request()).get(`/api/v1/admin/users/${demoUser.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.phone).toBe(DEMO_PHONE);
    expect(res.body.data.prompts.length).toBeGreaterThan(0);
  });

  it('filters prompts by ai_provider', async () => {
    const res = await authed(ctx.request()).get('/api/v1/admin/prompts?ai_provider=mock');
    expect(res.status).toBe(200);
    expect(res.body.data.every((p: { aiProvider: string }) => p.aiProvider === 'mock')).toBe(true);
  });

  it('exports CSV with UTF-8 BOM and Hebrew headers', async () => {
    const res = await authed(ctx.request()).get('/api/v1/admin/export/prompts');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.text.charCodeAt(0)).toBe(0xfeff);
    expect(res.text).toContain('קטגוריה');
  });

  it('protects admin routes (401 anonymous / 403 learner)', async () => {
    const anon = await ctx.request().get('/api/v1/admin/users');
    expect(anon.status).toBe(401);
    const login = await ctx.request().post('/api/v1/auth/login').send({ phone: DEMO_PHONE });
    const asLearner = await ctx.request()
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${login.body.data.token}`);
    expect(asLearner.status).toBe(403);
  });

  it('blocks category deletion when prompts reference it (409, Hebrew)', async () => {
    const cats = await ctx.request().get('/api/v1/categories');
    const withPrompts = cats.body.data.find((c: { promptsCount: number }) => c.promptsCount > 0);
    const res = await authed(ctx.request()).delete(`/api/v1/categories/${withPrompts.id}`);
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/לא ניתן למחוק/);
  });
});
