// Domain entities, DTOs and API envelope types

export type UserRole = 'user' | 'admin';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type AiProvider = 'openai' | 'mock';

export interface User {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  email: string | null;
  passwordHash?: string | null;
  createdAt: Date;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  createdAt: Date;
  subCategories: SubCategory[];
}

export interface SubCategory {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  createdAt: Date;
}

export interface Prompt {
  id: string;
  userId: string;
  categoryId: string;
  subCategoryId: string;
  prompt: string;
  response: string;
  difficultyLevel: DifficultyLevel;
  aiProvider: AiProvider;
  aiModel: string;
  isFallback: boolean;
  fallbackReason: string | null;
  tokensUsed: number | null;
  latencyMs: number;
  isFavorite: boolean;
  createdAt: Date;
}

// ---- DTOs ----

export interface UserDto {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  email: string | null;
  createdAt: string;
}

export interface SubCategoryDto {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
}

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  subCategories: SubCategoryDto[];
  promptsCount: number;
}

export interface PromptDto {
  id: string;
  userId: string;
  categoryId: string;
  subCategoryId: string;
  categoryName: string;
  subCategoryName: string;
  prompt: string;
  response: string;
  difficultyLevel: DifficultyLevel;
  aiProvider: AiProvider;
  aiModel: string;
  isFallback: boolean;
  fallbackReason: string | null;
  tokensUsed: number | null;
  latencyMs: number;
  isFavorite: boolean;
  createdAt: string;
}

export interface UserStatsDto {
  totalLessons: number;
  favoriteCount: number;
  topCategory: string | null;
  lessonsThisWeek: number;
}

export interface LessonGenerationMeta {
  aiProvider: AiProvider;
  aiModel: string;
  isFallback: boolean;
  fallbackReason: string | null;
  tokensUsed: number | null;
  latencyMs: number;
}

export interface LessonRequest {
  categoryId: string;
  subCategoryId: string;
  prompt: string;
  difficultyLevel: DifficultyLevel;
}

// ---- API envelope ----

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// ---- Repository filter types ----

export interface PromptFilters {
  page: number;
  limit: number;
  search?: string;
  categoryId?: string;
  subCategoryId?: string;
  isFavorite?: boolean;
  sort: 'newest' | 'oldest';
  userId?: string;
  aiProvider?: AiProvider;
  dateFrom?: string;
  dateTo?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminUserRow {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: UserRole;
  createdAt: Date;
  promptCount: number;
  lastActivityAt: Date | null;
}

export interface AdminOverview {
  totalUsers: number;
  totalPrompts: number;
  promptsLast7Days: number;
  openaiCount: number;
  mockCount: number;
  fallbackRate: number;
  avgLatencyMs: number;
  byCategory: { categoryId: string; categoryName: string; count: number }[];
  dailyActivity: { date: string; count: number }[];
}
