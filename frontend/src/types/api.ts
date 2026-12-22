// Shared TypeScript interfaces mirroring backend DTOs

export type UserRole = 'user' | 'admin';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type AiProvider = 'openai' | 'mock';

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

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AuthResponse {
  user: UserDto;
  token: string;
}

export interface HealthDto {
  status: string;
  version: string;
  storageDriver: 'postgres' | 'memory';
  databaseStatus: 'connected' | 'memory' | 'disconnected';
  aiProviderConfigured: boolean;
  uptimeSeconds: number;
  timestamp: string;
}

export interface AdminOverviewDto {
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

export interface AdminUserRowDto {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: UserRole;
  createdAt: string;
  promptCount: number;
  lastActivityAt: string | null;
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
    details?: Record<string, string>;
    requestId?: string;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;
