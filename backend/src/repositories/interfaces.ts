import {
  Category,
  CategoryDto,
  DifficultyLevel,
  LessonRequest,
  PaginatedResult,
  Prompt,
  PromptFilters,
  SubCategory,
  User,
} from '../models/entities';

export interface IUserRepository {
  create(data: { name: string; phone: string; role?: 'user' | 'admin'; email?: string; passwordHash?: string }): Promise<User>;
  findByPhone(phone: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  count(): Promise<number>;
  listPaged(opts: {
    page: number;
    limit: number;
    search?: string;
    sortBy: 'name' | 'created_at' | 'prompt_count';
    sortOrder: 'asc' | 'desc';
  }): Promise<PaginatedResult<User & { promptCount: number; lastActivityAt: Date | null }>>;
  findByIdWithHistory(id: string, page: number, limit: number): Promise<{ user: User; prompts: PaginatedResult<Prompt> } | null>;
}

export interface ICategoryRepository {
  listWithCounts(): Promise<CategoryDto[]>;
  findById(id: string): Promise<Category | null>;
  findSubCategoryById(id: string): Promise<SubCategory | null>;
  createCategory(data: { name: string; slug: string; description?: string; icon?: string }): Promise<Category>;
  createSubCategory(data: { name: string; slug: string; categoryId: string }): Promise<SubCategory>;
  deleteCategory(id: string): Promise<void>;
  hasPromptsForCategory(id: string): Promise<boolean>;
  seedIfEmpty(seed?: {
    categories: { name: string; slug: string; description: string; icon: string; subCategories: string[] }[];
  }): Promise<void>;
  seedAdminIfMissing?(admin: { email: string; passwordHash: string; name: string; phone: string }): Promise<void>;
  seedDemoData?(demo: {
    learnerName: string;
    learnerPhone: string;
    lessons: { categorySlug: string; subCategoryName: string; prompt: string; difficultyLevel: DifficultyLevel; response: string }[];
  }): Promise<void>;
}

export interface IPromptRepository {
  create(data: LessonRequest & { userId: string } & { response: string } & {
    aiProvider: 'openai' | 'mock';
    aiModel: string;
    isFallback: boolean;
    fallbackReason: string | null;
    tokensUsed: number | null;
    latencyMs: number;
  }): Promise<Prompt>;
  listForUser(userId: string, filters: PromptFilters): Promise<PaginatedResult<Prompt>>;
  findById(id: string): Promise<Prompt | null>;
  setFavorite(id: string, isFavorite: boolean): Promise<Prompt | null>;
  remove(id: string): Promise<boolean>;
  count(): Promise<number>;
  listAll(filters: PromptFilters): Promise<PaginatedResult<Prompt>>;
  userStats(userId: string): Promise<{
    totalLessons: number;
    favoriteCount: number;
    lessonsThisWeek: number;
  }>;
  topCategoryForUser(userId: string): Promise<string | null>;
}
