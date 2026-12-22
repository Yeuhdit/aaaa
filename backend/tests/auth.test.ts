import { describe, it, expect, beforeAll } from 'vitest';
import { createTestApp, DEMO_PHONE } from './helpers/testApp';

let ctx: Awaited<ReturnType<typeof createTestApp>>;

beforeAll(async () => {
  ctx = await createTestApp();
});

const api = () => ctx.request();

describe('Auth', () => {
  it('registers a new learner (201) and returns token', async () => {
    const res = await api().post('/api/v1/auth/register').send({
      name: 'נבחן בדיקה',
      phone: '052-1234567',
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.phone).toBe('0521234567');
    expect(res.body.data.token).toBeTruthy();
  });

  it('rejects duplicate phone with 409 and Hebrew message', async () => {
    const res = await api().post('/api/v1/auth/register').send({ name: 'כפילות', phone: DEMO_PHONE });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toMatch(/כבר רשום/);
  });

  it('logs in existing learner by phone', async () => {
    const res = await api().post('/api/v1/auth/login').send({ phone: DEMO_PHONE });
    expect(res.status).toBe(200);
    expect(res.body.data.user.name).toBe('ישראל ישראלי');
    expect(res.body.data.token).toBeTruthy();
  });

  it('rejects unknown phone with 401', async () => {
    const res = await api().post('/api/v1/auth/login').send({ phone: '0549999999' });
    expect(res.status).toBe(401);
  });

  it('admin login works and returns role admin', async () => {
    const bcrypt = (await import('bcryptjs')).default;
    await ctx.repos.users.create({
      name: 'מנהל בדיקה',
      phone: '0551111111',
      role: 'admin',
      email: 'admin@test.local',
      passwordHash: await bcrypt.hash('S3cretPass!', 4),
    });
    const res = await api().post('/api/v1/auth/admin/login').send({ email: 'admin@test.local', password: 'S3cretPass!' });
    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe('admin');
  });

  it('admin login fails with wrong password (401)', async () => {
    const res = await api().post('/api/v1/auth/admin/login').send({ email: 'admin@test.local', password: 'wrong' });
    expect(res.status).toBe(401);
  });

  it('blocks /prompts history without token (401)', async () => {
    const res = await api().get('/api/v1/prompts/history');
    expect(res.status).toBe(401);
  });

  it('blocks admin endpoints for non-admin token (403)', async () => {
    const login = await api().post('/api/v1/auth/login').send({ phone: DEMO_PHONE });
    const res = await api()
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${login.body.data.token}`);
    expect(res.status).toBe(403);
  });
});
