import { apiRequest, downloadFile } from './apiClient';
import type { AdminOverviewDto, AdminUserRowDto, PromptDto, PaginationMeta } from '@/types/api';

export interface AdminUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: 'name' | 'created_at' | 'prompt_count';
  sortOrder?: 'asc' | 'desc';
}

export interface AdminPromptsParams {
  page?: number;
  limit?: number;
  search?: string;
  user_id?: string;
  category_id?: string;
  sub_category_id?: string;
  ai_provider?: 'openai' | 'mock';
  dateFrom?: string;
  dateTo?: string;
  sort?: 'newest' | 'oldest';
}

export const adminApi = {
  async overview(): Promise<AdminOverviewDto> {
    const { data } = await apiRequest<AdminOverviewDto>('/api/v1/admin/overview');
    return data;
  },

  async users(params: AdminUsersParams): Promise<{ items: AdminUserRowDto[]; meta: PaginationMeta }> {
    const { data, meta } = await apiRequest<AdminUserRowDto[]>('/api/v1/admin/users', { params });
    return {
      items: data,
      meta: meta ?? { page: 1, limit: params.limit ?? 10, total: data.length, totalPages: 1 },
    };
  },

  async userDetail(id: string, page = 1, limit = 10) {
    const { data } = await apiRequest<{
      user: AdminUserRowDto;
      prompts: { id: string; prompt: string; response: string; difficultyLevel: string; aiProvider: string; createdAt: string }[];
    }>(`/api/v1/admin/users/${id}`, { params: { page, limit } });
    return data;
  },

  async prompts(params: AdminPromptsParams): Promise<{ items: PromptDto[]; meta: PaginationMeta }> {
    const { data, meta } = await apiRequest<PromptDto[]>('/api/v1/admin/prompts', { params });
    return {
      items: data,
      meta: meta ?? { page: 1, limit: params.limit ?? 10, total: data.length, totalPages: 1 },
    };
  },

  async exportCsv(params: AdminPromptsParams): Promise<void> {
    const query = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') query.set(k, String(v));
    }
    await downloadFile(`/api/v1/admin/export/prompts?${query.toString()}`, `prompts-export-${new Date().toISOString().slice(0, 10)}.csv`);
  },
};
