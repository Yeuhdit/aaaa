import { CategoryDto } from '../models/entities';
import { ICategoryRepository } from '../repositories/interfaces';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/AppError';
import { slugifyHebrew } from '../repositories/seedData';

export class CategoryService {
  constructor(private categories: ICategoryRepository) {}

  async list(): Promise<CategoryDto[]> {
    return this.categories.listWithCounts();
  }

  async subCategoriesForCategory(categoryId: string) {
    const cat = await this.categories.findById(categoryId);
    if (!cat) throw new NotFoundError('הקטגוריה לא נמצאה');
    const all = await this.categories.listWithCounts();
    const found = all.find((c) => c.id === categoryId);
    return found?.subCategories ?? [];
  }

  async createCategory(data: { name: string; description?: string; icon?: string }): Promise<CategoryDto> {
    const existing = await this.categories.listWithCounts();
    if (existing.some((c) => c.name === data.name)) {
      throw new ConflictError('קטגוריה בשם זה כבר קיימת');
    }
    const slug = slugifyHebrew(data.name, 'cat');
    if (existing.some((c) => c.slug === slug)) {
      throw new ConflictError('קטגוריה עם מזהה דומה כבר קיימת');
    }
    const created = await this.categories.createCategory({
      name: data.name,
      slug,
      description: data.description,
      icon: data.icon,
    });
    return {
      id: created.id,
      name: created.name,
      slug: created.slug,
      description: created.description,
      icon: created.icon,
      subCategories: [],
      promptsCount: 0,
    };
  }

  async createSubCategory(categoryId: string, name: string) {
    const cat = await this.categories.findById(categoryId);
    if (!cat) throw new NotFoundError('הקטגוריה לא נמצאה');
    const all = await this.categories.listWithCounts();
    const dto = all.find((c) => c.id === categoryId);
    if (dto?.subCategories.some((s) => s.name === name)) {
      throw new ConflictError('תת-קטגוריה בשם זה כבר קיימת בקטגוריה');
    }
    const slug = slugifyHebrew(name, 'sub');
    if (dto?.subCategories.some((s) => s.slug === slug)) {
      throw new ConflictError('תת-קטגוריה עם מזהה דומה כבר קיימת');
    }
    const created = await this.categories.createSubCategory({ name, slug, categoryId });
    return { id: created.id, name: created.name, slug: created.slug, categoryId };
  }

  async deleteCategory(id: string): Promise<void> {
    const cat = await this.categories.findById(id);
    if (!cat) throw new NotFoundError('הקטגוריה לא נמצאה');
    if (await this.categories.hasPromptsForCategory(id)) {
      throw new ConflictError('לא ניתן למחוק קטגוריה שקיימים בה שיעורים. מחקו או העבירו את השיעורים תחילה.');
    }
    await this.categories.deleteCategory(id);
  }

  /** Validates that a sub-category belongs to a category (used by PromptService). */
  async validatePair(categoryId: string, subCategoryId: string): Promise<{ categoryName: string; subCategoryName: string }> {
    const cat = await this.categories.findById(categoryId);
    if (!cat) throw new BadRequestError('הקטגוריה שנבחרה לא נמצאה');
    const sub = await this.categories.findSubCategoryById(subCategoryId);
    if (!sub) throw new BadRequestError('תת-הקטגוריה שנבחרה לא נמצאה');
    if (sub.categoryId !== categoryId) {
      throw new BadRequestError('תת-הקטגוריה לא שייכת לקטגוריה שנבחרה');
    }
    return { categoryName: cat.name, subCategoryName: sub.name };
  }
}
