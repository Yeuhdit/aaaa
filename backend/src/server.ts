import 'dotenv/config';
import { loadEnv } from './config/env';
import { initRepositories } from './repositories';
import { createApp } from './app';
import { logger } from './utils/logger';

async function main(): Promise<void> {
  const env = loadEnv();
  const repos = await initRepositories();
  const app = createApp(repos);

  const server = app.listen(env.PORT, () => {
    logger.info(`API server listening on port ${env.PORT}`, {
      nodeEnv: env.NODE_ENV,
      storageDriver: repos.driver,
      aiProviderConfigured: Boolean(env.OPENAI_API_KEY?.trim()),
      docsUrl: `http://localhost:${env.PORT}/api-docs`,
    });
  });

  const shutdown = (signal: string): void => {
    logger.info(`${signal} received — shutting down gracefully`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  logger.error('Fatal startup error', {
    message: err instanceof Error ? err.message : String(err),
  });
  process.exit(1);
});
