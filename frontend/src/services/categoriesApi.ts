import { apiRequest } from './apiClient';
import type { CategoryDto, SubCategoryDto } from '@/types/api';

export const categoriesApi = {
  async list(): Promise<CategoryDto[]> {
    const { data } = await apiRequest<CategoryDto[]>('/api/v1/categories', { auth: false });
    return data;
  },

  async subCategories(categoryId: string): Promise<SubCategoryDto[]> {
    const { data } = await apiRequest<SubCategoryDto[]>(
      `/api/v1/categories/${categoryId}/sub-categories`,
      { auth: false }
    );
    return data;
  },

  async createCategory(name: string, description?: string, icon?: string): Promise<CategoryDto> {
    const { data } = await apiRequest<CategoryDto>('/api/v1/categories', {
      method: 'POST',
      body: { name, description, icon },
    });
    return data;
  },

  async createSubCategory(categoryId: string, name: string): Promise<SubCategoryDto> {
    const { data } = await apiRequest<SubCategoryDto>(`/api/v1/categories/${categoryId}/sub-categories`, {
      method: 'POST',
      body: { name },
    });
    return data;
  },

  async deleteCategory(categoryId: string): Promise<void> {
    await apiRequest(`/api/v1/categories/${categoryId}`, { method: 'DELETE' });
  },
};
