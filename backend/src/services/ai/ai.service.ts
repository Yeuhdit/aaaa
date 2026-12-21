import { logger } from '../../utils/logger';
import { LessonGenerationMeta } from '../../models/entities';
import { IAIProvider, LessonGenerationInput, LessonGenerationResult } from './aiProvider.interface';
import { MockAIProvider } from './mock.provider';
import { OpenAIProvider, OpenAIClassifiedError } from './openai.provider';

export interface LessonGenerationOutput extends LessonGenerationResult {
  meta: LessonGenerationMeta;
}

/**
 * Orchestrator: tries the OpenAI provider first and falls back safely to the
 * Hebrew Mock provider on any failure (missing key, 429, timeout, 5xx, bad payload).
 */
export class AIService {
  private primary: IAIProvider | null;
  private fallback: MockAIProvider;

  constructor(primary: IAIProvider | null = null, fallback: MockAIProvider = new MockAIProvider()) {
    this.primary = primary ?? (OpenAIProvider.isConfigured() ? new OpenAIProvider() : null);
    this.fallback = fallback;
  }

  get activeProviderName(): 'openai' | 'mock' {
    return this.primary ? 'openai' : 'mock';
  }

  async generateLesson(input: LessonGenerationInput): Promise<LessonGenerationOutput> {
    const started = Date.now();

    if (this.primary) {
      try {
        const result = await this.primary.generateLesson(input);
        const meta: LessonGenerationMeta = {
          aiProvider: 'openai',
          aiModel: result.meta.aiModel,
          isFallback: false,
          fallbackReason: null,
          tokensUsed: result.meta.tokensUsed ?? null,
          latencyMs: result.meta.latencyMs ?? Date.now() - started,
        };
        return { content: result.content, meta };
      } catch (err) {
        const reason =
          err instanceof OpenAIClassifiedError
            ? err.fallbackReason
            : 'upstream_error';
        logger.warn('OpenAI generation failed; falling back to mock provider', { reason });
        const mockResult = await this.fallback.generateLesson(input);
        return {
          content: mockResult.content,
          meta: {
            aiProvider: 'mock',
            aiModel: mockResult.meta.aiModel,
            isFallback: true,
            fallbackReason: reason,
            tokensUsed: null,
            latencyMs: Date.now() - started,
          },
        };
      }
    }

    const mockResult = await this.fallback.generateLesson(input);
    return {
      content: mockResult.content,
      meta: {
        aiProvider: 'mock',
        aiModel: mockResult.meta.aiModel,
        isFallback: false,
        fallbackReason: 'missing_api_key',
        tokensUsed: null,
        latencyMs: Date.now() - started,
      },
    };
  }
}
