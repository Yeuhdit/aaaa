import { describe, it, expect } from 'vitest';
import { AIService } from '../src/services/ai/ai.service';
import { OpenAIProvider } from '../src/services/ai/openai.provider';
import { MockAIProvider } from '../src/services/ai/mock.provider';
import { OpenAIClassifiedError } from '../src/services/ai/openai.provider';
import type { IAIProvider } from '../src/services/ai/aiProvider.interface';

const input = {
  categoryName: 'מדעים',
  subCategoryName: 'חלל',
  difficultyLevel: 'beginner' as const,
  prompt: 'למד אותי על חורים שחורים',
};

describe('AI Service fallback behavior', () => {
  it('falls back to mock when OPENAI_API_KEY is missing', async () => {
    const original = process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    try {
      const svc = new AIService();
      expect(svc.activeProviderName).toBe('mock');
      const result = await svc.generateLesson(input);
      expect(result.meta.aiProvider).toBe('mock');
      expect(result.meta.fallbackReason).toBe('missing_api_key');
      expect(result.content).toContain('## מבוא קצר');
      expect(result.content).toContain('## שאלות תרגול לבדיקה עצמית');
    } finally {
      if (original !== undefined) process.env.OPENAI_API_KEY = original;
    }
  });

  it('falls back with fallbackReason=rate_limited when OpenAI returns 429', async () => {
    const failing: IAIProvider = {
      name: 'openai',
      model: 'gpt-4o-mini',
      generateLesson: async () => {
        throw new OpenAIClassifiedError('rate_limited');
      },
    };
    const svc = new AIService(failing);
    const result = await svc.generateLesson(input);
    expect(result.meta.aiProvider).toBe('mock');
    expect(result.meta.isFallback).toBe(true);
    expect(result.meta.fallbackReason).toBe('rate_limited');
    expect(result.content).toContain('חורים שחורים');
  });

  it('uses OpenAI result when the call succeeds', async () => {
    const ok: IAIProvider = {
      name: 'openai',
      model: 'gpt-4o-mini',
      generateLesson: async () => ({
        content: '## מבוא קצר\nתשובה מ-OpenAI לבדיקה.',
        meta: { aiProvider: 'openai', aiModel: 'gpt-4o-mini', isFallback: false, fallbackReason: null, tokensUsed: 123 },
      }),
    };
    const svc = new AIService(ok);
    const result = await svc.generateLesson(input);
    expect(result.meta.aiProvider).toBe('openai');
    expect(result.meta.isFallback).toBe(false);
    expect(result.meta.tokensUsed).toBe(123);
  });

  it('mock provider produces structured topic-aware Hebrew lessons', async () => {
    const mock = new MockAIProvider();
    const result = await mock.generateLesson(input);
    expect(result.content).toContain('מבוא קצר');
    expect(result.content).toContain('חורים שחורים');
    expect(result.content).toContain('סיכום ב-3 נקודות מפתח');
    const generic = await mock.generateLesson({ ...input, prompt: 'תן לי שיעור על נושא כלשהו' });
    expect(generic.content).toContain('## מבוא קצר');
    expect(generic.content).toContain('## סיכום ב-3 נקודות מפתח');
  });

  it('never exposes the API key in generated metadata', async () => {
    process.env.OPENAI_API_KEY = 'sk-super-secret-key-for-test';
    try {
      const svc = new AIService();
      const result = await svc.generateLesson(input);
      expect(JSON.stringify(result.meta)).not.toContain('sk-super-secret-key-for-test');
    } finally {
      delete process.env.OPENAI_API_KEY;
    }
  });

  it('OpenAIProvider.isConfigured reflects key presence without leaking it', () => {
    process.env.OPENAI_API_KEY = 'sk-present';
    expect(OpenAIProvider.isConfigured()).toBe(true);
    delete process.env.OPENAI_API_KEY;
    expect(OpenAIProvider.isConfigured()).toBe(false);
  });
});
