import { apiRequest } from './apiClient';
import type { PromptDto, UserStatsDto, PaginationMeta } from '@/types/api';

export interface HistoryParams {
  page?: number;
  limit?: number;
  search?: string;
  category_id?: string;
  sub_category_id?: string;
  is_favorite?: boolean;
  sort?: 'newest' | 'oldest';
}

export const promptsApi = {
  async create(categoryId: string, subCategoryId: string, prompt: string, difficultyLevel: string): Promise<PromptDto> {
    const { data } = await apiRequest<PromptDto>('/api/v1/prompts', {
      method: 'POST',
      body: {
        category_id: categoryId,
        sub_category_id: subCategoryId,
        prompt,
        difficulty_level: difficultyLevel,
      },
      timeoutMs: 60000,
    });
    return data;
  },

  async history(params: HistoryParams): Promise<{ items: PromptDto[]; meta: PaginationMeta }> {
    const { data, meta } = await apiRequest<PromptDto[]>('/api/v1/prompts/history', {
      params: {
        page: params.page,
        limit: params.limit,
        search: params.search,
        category_id: params.category_id,
        sub_category_id: params.sub_category_id,
        is_favorite: params.is_favorite === undefined ? undefined : String(params.is_favorite),
        sort: params.sort,
      },
    });
    return {
      items: data,
      meta: meta ?? { page: 1, limit: params.limit ?? 10, total: data.length, totalPages: 1 },
    };
  },

  async stats(): Promise<UserStatsDto> {
    const { data } = await apiRequest<UserStatsDto>('/api/v1/prompts/stats');
    return data;
  },

  async getById(id: string): Promise<PromptDto> {
    const { data } = await apiRequest<PromptDto>(`/api/v1/prompts/${id}`);
    return data;
  },

  async toggleFavorite(id: string): Promise<PromptDto> {
    const { data } = await apiRequest<PromptDto>(`/api/v1/prompts/${id}/favorite`, { method: 'PATCH' });
    return data;
  },

  async remove(id: string): Promise<void> {
    await apiRequest(`/api/v1/prompts/${id}`, { method: 'DELETE' });
  },
};
