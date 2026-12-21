import { DifficultyLevel, LessonGenerationMeta } from '../../models/entities';

export interface LessonGenerationInput {
  categoryName: string;
  subCategoryName: string;
  difficultyLevel: DifficultyLevel;
  prompt: string;
}

export interface LessonGenerationResult {
  content: string;
  meta: Omit<LessonGenerationMeta, 'latencyMs'> & { latencyMs?: number };
}

export interface IAIProvider {
  readonly name: 'openai' | 'mock';
  readonly model: string;
  generateLesson(input: LessonGenerationInput): Promise<LessonGenerationResult>;
}
