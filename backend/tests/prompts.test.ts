import { describe, it, expect, beforeAll } from 'vitest';
import { createTestApp, DEMO_PHONE } from './helpers/testApp';

let ctx: Awaited<ReturnType<typeof createTestApp>>;

beforeAll(async () => {
  ctx = await createTestApp();
});

function authed(token: string) {
  return (req: import('supertest').Test) => req.set('Authorization', `Bearer ${token}`);
}

describe('Prompts / Lessons', () => {
  let token: string;
  let categoryId: string;
  let subCategoryId: string;
  let lessonId: string;

  beforeAll(async () => {
    const login = await ctx.request().post('/api/v1/auth/login').send({ phone: DEMO_PHONE });
    token = login.body.data.token;
    const cats = await ctx.request().get('/api/v1/categories');
    const science = cats.body.data.find((c: { slug: string }) => c.slug === 'science');
    categoryId = science.id;
    subCategoryId = science.subCategories.find((s: { slug: string }) => s.slug === 'space').id;
  });

  it('creates a lesson with mock AI and full metadata (201)', async () => {
    const res = await authed(token)(ctx.request())
      .post('/api/v1/prompts')
      .send({ category_id: categoryId, sub_category_id: subCategoryId, prompt: 'למד אותי על כוכבי לכת' });
    expect(res.status).toBe(201);
    expect(res.body.data.response).toContain('## מבוא קצר');
    expect(res.body.data.aiProvider).toBe('mock');
    lessonId = res.body.data.id;
  });

  it('isolates history per user (ownership)', async () => {
    const reg = await ctx.request().post('/api/v1/auth/register').send({ name: 'משתמש שני', phone: '0531111111' });
    const res = await ctx.request()
      .get('/api/v1/prompts/history')
      .set('Authorization', `Bearer ${reg.body.data.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every((p: { userId: string }) => p.userId === reg.body.data.user.id)).toBe(true);
  });

  it('paginates history with meta', async () => {
    const res = await authed(token)(ctx.request()).get('/api/v1/prompts/history?page=1&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 2 });
    expect(res.body.data.length).toBeLessThanOrEqual(2);
  });

  it('searches history', async () => {
    const res = await authed(token)(ctx.request())
      .get('/api/v1/prompts/history?search=' + encodeURIComponent('חורים שחורים'));
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].prompt).toContain('חורים שחורים');
  });

  it('returns lesson by id for the owner', async () => {
    const res = await authed(token)(ctx.request()).get(`/api/v1/prompts/${lessonId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(lessonId);
  });

  it("blocks another user's lesson (403)", async () => {
    const reg = await ctx.request().post('/api/v1/auth/register').send({ name: 'משתמש שלישי', phone: '0542222222' });
    const res = await ctx.request()
      .get(`/api/v1/prompts/${lessonId}`)
      .set('Authorization', `Bearer ${reg.body.data.token}`);
    expect(res.status).toBe(403);
  });

  it('toggles favorite on and off', async () => {
    const on = await authed(token)(ctx.request()).patch(`/api/v1/prompts/${lessonId}/favorite`);
    expect(on.status).toBe(200);
    expect(on.body.data.isFavorite).toBe(true);
    const off = await authed(token)(ctx.request()).patch(`/api/v1/prompts/${lessonId}/favorite`);
    expect(off.body.data.isFavorite).toBe(false);
  });

  it('filters history by favorites', async () => {
    await authed(token)(ctx.request()).patch(`/api/v1/prompts/${lessonId}/favorite`);
    const res = await authed(token)(ctx.request()).get('/api/v1/prompts/history?is_favorite=true');
    expect(res.body.data.every((p: { isFavorite: boolean }) => p.isFavorite)).toBe(true);
    await authed(token)(ctx.request()).patch(`/api/v1/prompts/${lessonId}/favorite`);
  });

  it('returns personal stats', async () => {
    const res = await authed(token)(ctx.request()).get('/api/v1/prompts/stats');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('totalLessons');
    expect(res.body.data).toHaveProperty('topCategory');
  });

  it('deletes own lesson and then 404s', async () => {
    const del = await authed(token)(ctx.request()).delete(`/api/v1/prompts/${lessonId}`);
    expect(del.status).toBe(200);
    const get = await authed(token)(ctx.request()).get(`/api/v1/prompts/${lessonId}`);
    expect(get.status).toBe(404);
  });
});
