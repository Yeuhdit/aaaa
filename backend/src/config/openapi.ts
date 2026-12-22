import { getEnv } from './env';

/**
 * Complete OpenAPI 3.0 specification object (compiled-safe; no JSDoc scraping).
 * Documents the /api/v1 REST contract consumed by the Hebrew RTL frontend.
 */
export function buildOpenApiSpec() {
  const env = getEnv();
  const serverUrl = `http://localhost:${env.PORT}`;

  const envelope = (dataSchema: object, withMeta = false) => ({
    type: 'object',
    properties: {
      success: { type: 'boolean', example: true },
      data: dataSchema,
      ...(withMeta
        ? {
            meta: {
              type: 'object',
              properties: {
                page: { type: 'integer', example: 1 },
                limit: { type: 'integer', example: 10 },
                total: { type: 'integer', example: 42 },
                totalPages: { type: 'integer', example: 5 },
              },
            },
          }
        : {}),
    },
    required: ['success', 'data'],
  });

  const errorResponse = (messageHeb: string, code: string) => ({
    type: 'object',
    properties: {
      success: { type: 'boolean', example: false },
      error: {
        type: 'object',
        properties: {
          code: { type: 'string', example: code },
          message: { type: 'string', example: messageHeb },
          details: { type: 'object', nullable: true },
          requestId: { type: 'string', example: 'b8f1c2e3-1234-5678-9abc-def012345678' },
        },
      },
    },
  });

  const commonErrors = {
    400: { description: 'שגיאת ולידציה', content: { 'application/json': { schema: errorResponse('נתונים שנשלחו אינם תקינים', 'BAD_REQUEST') } } },
    401: { description: 'לא מאומת', content: { 'application/json': { schema: errorResponse('נדרש אימות', 'UNAUTHORIZED') } } },
    403: { description: 'אין הרשאה', content: { 'application/json': { schema: errorResponse('הגישה מותרת למנהלים בלבד', 'FORBIDDEN') } } },
    404: { description: 'לא נמצא', content: { 'application/json': { schema: errorResponse('לא נמצא', 'NOT_FOUND') } } },
    409: { description: 'כבר קיים', content: { 'application/json': { schema: errorResponse('כבר קיים במערכת', 'CONFLICT') } } },
    429: { description: 'חריגה ממגבלת קצב', content: { 'application/json': { schema: errorResponse('יותר מדי בקשות', 'TOO_MANY_REQUESTS') } } },
  };

  const userDto = {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid' },
      name: { type: 'string', example: 'ישראל ישראלי' },
      phone: { type: 'string', example: '0500000001' },
      role: { type: 'string', enum: ['user', 'admin'] },
      email: { type: 'string', nullable: true },
      createdAt: { type: 'string', format: 'date-time' },
    },
  };

  const promptDto = {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid' },
      userId: { type: 'string' },
      categoryId: { type: 'string' },
      subCategoryId: { type: 'string' },
      categoryName: { type: 'string', example: 'מדעים' },
      subCategoryName: { type: 'string', example: 'חלל' },
      prompt: { type: 'string', example: 'למד אותי על חורים שחורים' },
      response: { type: 'string', description: 'Markdown lesson in Hebrew' },
      difficultyLevel: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
      aiProvider: { type: 'string', enum: ['openai', 'mock'] },
      aiModel: { type: 'string' },
      isFallback: { type: 'boolean' },
      fallbackReason: { type: 'string', nullable: true },
      tokensUsed: { type: 'integer', nullable: true },
      latencyMs: { type: 'integer' },
      isFavorite: { type: 'boolean' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  };

  const categoryDto = {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid' },
      name: { type: 'string', example: 'מדעים' },
      slug: { type: 'string', example: 'science' },
      description: { type: 'string', nullable: true },
      icon: { type: 'string', nullable: true, example: '🔬' },
      subCategories: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string', example: 'חלל' },
            slug: { type: 'string', example: 'space' },
            categoryId: { type: 'string' },
          },
        },
      },
      promptsCount: { type: 'integer' },
    },
  };

  const security = [{ bearerAuth: [] }];

  return {
    openapi: '3.0.3',
    info: {
      title: 'AI-Driven Learning Platform API',
      version: '1.0.0',
      description:
        'REST API for an AI-driven Hebrew learning platform (Mini MVP). ' +
        'Learners register with an Israeli phone number, generate AI lessons by category/sub-category, ' +
        'manage their personal history, and admins manage analytics, users, prompts and categories. ' +
        'All user-facing messages are in Hebrew; the API contract itself is in English.',
    },
    servers: [{ url: serverUrl }],
    tags: [
      { name: 'Health', description: 'Service health and configuration status' },
      { name: 'Auth', description: 'Learner register/login, admin login, current user' },
      { name: 'Categories', description: 'Category and sub-category browsing and admin CRUD' },
      { name: 'Prompts', description: 'AI lesson generation and personal history' },
      { name: 'Admin', description: 'Admin analytics, users, prompts, CSV export' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        User: userDto,
        Prompt: promptDto,
        Category: categoryDto,
      },
    },
    paths: {
      '/api/v1/health': {
        get: {
          tags: ['Health'],
          summary: 'Service health',
          responses: {
            200: {
              description: 'Health status',
              content: {
                'application/json': {
                  schema: envelope({
                    type: 'object',
                    properties: {
                      status: { type: 'string', example: 'ok' },
                      version: { type: 'string', example: '1.0.0' },
                      storageDriver: { type: 'string', enum: ['postgres', 'memory'] },
                      databaseStatus: { type: 'string', enum: ['connected', 'memory', 'disconnected'] },
                      aiProviderConfigured: { type: 'boolean', description: 'Never leaks the API key' },
                      uptimeSeconds: { type: 'integer' },
                      timestamp: { type: 'string', format: 'date-time' },
                    },
                  }),
                },
              },
            },
          },
        },
      },
      '/api/v1/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Learner registration',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'phone'],
                  properties: {
                    name: { type: 'string', example: 'ישראל ישראלי', minLength: 2, maxLength: 60 },
                    phone: { type: 'string', example: '050-0000001', description: 'Israeli phone; normalized server-side' },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: 'Registered',
              content: {
                'application/json': {
                  schema: envelope({
                    type: 'object',
                    properties: { user: userDto, token: { type: 'string' } },
                  }),
                },
              },
            },
            ...commonErrors,
          },
        },
      },
      '/api/v1/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Learner login by phone',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['phone'],
                  properties: { phone: { type: 'string', example: '050-0000001' } },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Logged in',
              content: {
                'application/json': {
                  schema: envelope({ type: 'object', properties: { user: userDto, token: { type: 'string' } } }),
                },
              },
            },
            ...commonErrors,
          },
        },
      },
      '/api/v1/auth/admin/login': {
        post: {
          tags: ['Auth'],
          summary: 'Admin login (email + password)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password'],
                  properties: {
                    email: { type: 'string', format: 'email' },
                    password: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Admin logged in (role=admin)',
              content: {
                'application/json': {
                  schema: envelope({ type: 'object', properties: { user: userDto, token: { type: 'string' } } }),
                },
              },
            },
            ...commonErrors,
          },
        },
      },
      '/api/v1/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Current authenticated user',
          security,
          responses: {
            200: { description: 'Current user DTO', content: { 'application/json': { schema: envelope(userDto) } } },
            ...commonErrors,
          },
        },
      },
      '/api/v1/categories': {
        get: {
          tags: ['Categories'],
          summary: 'List categories with nested sub-categories and counts',
          responses: {
            200: {
              description: 'Categories list',
              content: { 'application/json': { schema: envelope({ type: 'array', items: categoryDto }) } },
            },
          },
        },
        post: {
          tags: ['Categories'],
          summary: 'Create category (admin)',
          security,
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name'],
                  properties: {
                    name: { type: 'string' },
                    description: { type: 'string' },
                    icon: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: { 201: { description: 'Created' }, ...commonErrors },
        },
      },
      '/api/v1/categories/{id}/sub-categories': {
        get: {
          tags: ['Categories'],
          summary: 'List sub-categories of a category',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Sub-categories' },
            ...commonErrors,
          },
        },
        post: {
          tags: ['Categories'],
          summary: 'Create sub-category (admin)',
          security,
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { type: 'object', required: ['name'], properties: { name: { type: 'string' } } } },
            },
          },
          responses: { 201: { description: 'Created' }, ...commonErrors },
        },
      },
      '/api/v1/categories/{id}': {
        delete: {
          tags: ['Categories'],
          summary: 'Delete category (admin)',
          security,
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Deleted' },
            ...commonErrors,
          },
        },
      },
      '/api/v1/prompts': {
        post: {
          tags: ['Prompts'],
          summary: 'Generate an AI lesson (rate-limited)',
          security,
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['category_id', 'sub_category_id', 'prompt'],
                  properties: {
                    category_id: { type: 'string' },
                    sub_category_id: { type: 'string' },
                    prompt: { type: 'string', minLength: 3, maxLength: 2000, example: 'למד אותי על חורים שחורים' },
                    difficulty_level: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Lesson generated and saved', content: { 'application/json': { schema: envelope(promptDto) } } },
            ...commonErrors,
          },
        },
      },
      '/api/v1/prompts/history': {
        get: {
          tags: ['Prompts'],
          summary: 'Personal lesson history (paginated, searchable)',
          security,
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10, maximum: 50 } },
            { name: 'search', in: 'query', schema: { type: 'string' } },
            { name: 'category_id', in: 'query', schema: { type: 'string' } },
            { name: 'sub_category_id', in: 'query', schema: { type: 'string' } },
            { name: 'is_favorite', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
            { name: 'sort', in: 'query', schema: { type: 'string', enum: ['newest', 'oldest'], default: 'newest' } },
          ],
          responses: {
            200: {
              description: 'History page',
              content: { 'application/json': { schema: envelope({ type: 'array', items: promptDto }, true) } },
            },
            ...commonErrors,
          },
        },
      },
      '/api/v1/prompts/stats': {
        get: {
          tags: ['Prompts'],
          summary: 'Personal stats',
          security,
          responses: {
            200: {
              description: 'User stats',
              content: {
                'application/json': {
                  schema: envelope({
                    type: 'object',
                    properties: {
                      totalLessons: { type: 'integer' },
                      favoriteCount: { type: 'integer' },
                      topCategory: { type: 'string', nullable: true },
                      lessonsThisWeek: { type: 'integer' },
                    },
                  }),
                },
              },
            },
            ...commonErrors,
          },
        },
      },
      '/api/v1/prompts/{id}': {
        get: {
          tags: ['Prompts'],
          summary: 'Get single lesson (ownership enforced; admin can view any)',
          security,
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Lesson' }, ...commonErrors },
        },
        delete: {
          tags: ['Prompts'],
          summary: 'Delete lesson (ownership enforced)',
          security,
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Deleted' }, ...commonErrors },
        },
      },
      '/api/v1/prompts/{id}/favorite': {
        patch: {
          tags: ['Prompts'],
          summary: 'Toggle favorite (ownership enforced)',
          security,
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Updated lesson' }, ...commonErrors },
        },
      },
      '/api/v1/admin/overview': {
        get: {
          tags: ['Admin'],
          summary: 'KPI totals, per-category counts and 14-day activity',
          security,
          responses: { 200: { description: 'Overview' }, ...commonErrors },
        },
      },
      '/api/v1/admin/users': {
        get: {
          tags: ['Admin'],
          summary: 'Paginated, searchable, sortable users with lesson counts',
          security,
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer' } },
            { name: 'limit', in: 'query', schema: { type: 'integer' } },
            { name: 'search', in: 'query', schema: { type: 'string' } },
            { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['name', 'created_at', 'prompt_count'] } },
            { name: 'sortOrder', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
          ],
          responses: { 200: { description: 'Users page' }, ...commonErrors },
        },
      },
      '/api/v1/admin/users/{id}': {
        get: {
          tags: ['Admin'],
          summary: 'User details + paginated lesson history',
          security,
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'User detail' }, ...commonErrors },
        },
      },
      '/api/v1/admin/prompts': {
        get: {
          tags: ['Admin'],
          summary: 'All prompts across users, paginated and filterable',
          security,
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer' } },
            { name: 'limit', in: 'query', schema: { type: 'integer' } },
            { name: 'search', in: 'query', schema: { type: 'string' } },
            { name: 'user_id', in: 'query', schema: { type: 'string' } },
            { name: 'category_id', in: 'query', schema: { type: 'string' } },
            { name: 'sub_category_id', in: 'query', schema: { type: 'string' } },
            { name: 'ai_provider', in: 'query', schema: { type: 'string', enum: ['openai', 'mock'] } },
            { name: 'dateFrom', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'dateTo', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'sort', in: 'query', schema: { type: 'string', enum: ['newest', 'oldest'] } },
          ],
          responses: { 200: { description: 'Prompts page' }, ...commonErrors },
        },
      },
      '/api/v1/admin/export/prompts': {
        get: {
          tags: ['Admin'],
          summary: 'CSV export (UTF-8 BOM, formula-injection safe)',
          security,
          responses: {
            200: {
              description: 'CSV file download (opens Hebrew correctly in Excel)',
              content: { 'text/csv': { schema: { type: 'string' } } },
            },
            ...commonErrors,
          },
        },
      },
    },
  } as const;
}
