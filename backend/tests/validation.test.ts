import { describe, it, expect, beforeAll } from 'vitest';
import { createTestApp, DEMO_PHONE } from './helpers/testApp';
import { normalizeIsraeliPhone } from '../src/utils/phone';

let ctx: Awaited<ReturnType<typeof createTestApp>>;

beforeAll(async () => {
  ctx = await createTestApp();
});

const api = () => ctx.request();

describe('Phone normalization', () => {
  it('normalizes common Israeli formats', () => {
    expect(normalizeIsraeliPhone('050-0000001')).toBe('0500000001');
    expect(normalizeIsraeliPhone('0500000001')).toBe('0500000001');
    expect(normalizeIsraeliPhone('+972-50-000-0001')).toBe('0500000001');
    expect(normalizeIsraeliPhone('972-50-000-0001')).toBe('0500000001');
    expect(normalizeIsraeliPhone('02-1234567')).toBe('021234567');
    expect(normalizeIsraeliPhone('12345')).toBe(null);
    expect(normalizeIsraeliPhone('')).toBe(null);
  });
});

describe('Prompt validation', () => {
  let token: string;

  beforeAll(async () => {
    const login = await api().post('/api/v1/auth/login').send({ phone: DEMO_PHONE });
    token = login.body.data.token;
  });

  async function firstCategory() {
    const cats = await api().get('/api/v1/categories');
    return cats.body.data[0];
  }

  it('rejects prompts shorter than 3 chars with Hebrew field error', async () => {
    const cat = await firstCategory();
    const res = await api()
      .post('/api/v1/prompts')
      .set('Authorization', `Bearer ${token}`)
      .send({ category_id: cat.id, sub_category_id: cat.subCategories[0].id, prompt: 'ab' });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body.error.details)).toMatch(/3 תווים/);
  });

  it('rejects prompts longer than 2000 chars', async () => {
    const cat = await firstCategory();
    const res = await api()
      .post('/api/v1/prompts')
      .set('Authorization', `Bearer ${token}`)
      .send({ category_id: cat.id, sub_category_id: cat.subCategories[0].id, prompt: 'א'.repeat(2001) });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body.error.details)).toMatch(/2000/);
  });

  it('rejects mismatched category/sub-category with 400 and Hebrew message', async () => {
    const cats = await api().get('/api/v1/categories');
    const catA = cats.body.data[0];
    const catB = cats.body.data[1];
    const res = await api()
      .post('/api/v1/prompts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        category_id: catA.id,
        sub_category_id: catB.subCategories[0].id,
        prompt: 'שאלה תקינה לבדיקה',
      });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/לא שייכת/);
  });

  it('rejects invalid difficulty level', async () => {
    const cat = await firstCategory();
    const res = await api()
      .post('/api/v1/prompts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        category_id: cat.id,
        sub_category_id: cat.subCategories[0].id,
        prompt: 'שאלה תקינה לבדיקה',
        difficulty_level: 'expert',
      });
    expect(res.status).toBe(400);
  });

  it('rejects malformed phone on register with Hebrew message', async () => {
    const res = await api().post('/api/v1/auth/register').send({ name: 'בדיקה', phone: 'abc' });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body.error.details ?? res.body.error.message)).toMatch(/טלפון/);
  });
});
