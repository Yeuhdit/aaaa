import express, { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { getEnv } from './config/env';
import { Repositories } from './repositories';
import { buildApiRouter } from './routes';
import { requestIdMiddleware } from './middleware/requestId.middleware';
import { errorMiddleware, notFoundHandler } from './middleware/error.middleware';
import { apiRateLimiter } from './middleware/rateLimit.middleware';
import { buildOpenApiSpec } from './config/openapi';
import swaggerUi from 'swagger-ui-express';

export function createApp(repos: Repositories): Express {
  const app = express();
  const env = getEnv();
  const isProd = env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(requestIdMiddleware);

  const origins = env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean);
  app.use(
    cors({
      origin: origins.length === 1 ? origins[0] : origins,
      credentials: false,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  app.use(
    helmet({
      contentSecurityPolicy: isProd
        ? {
            directives: {
              ...helmet.contentSecurityPolicy.getDefaultDirectives(),
              'script-src': ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
              'style-src': ["'self'", "'unsafe-inline'"],
              'img-src': ["'self'", 'data:'],
              'worker-src': ["'self'", 'blob:'],
            },
          }
        : false,
    })
  );

  app.use('/api', apiRateLimiter);

  app.use('/api', buildApiRouter(repos));

  app.get('/api-docs.json', (_req, res) => {
    res.json(buildOpenApiSpec());
  });
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(buildOpenApiSpec(), {
      swaggerOptions: { persistAuthorization: true },
    })
  );

  app.use('/api', notFoundHandler);

  app.use(errorMiddleware);

  return app;
}
