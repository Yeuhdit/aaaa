import { Request, Response } from 'express';
import { getEnv } from '../config/env';
import { resolveStorageDriver } from '../config/database';
import { OpenAIProvider } from '../services/ai/openai.provider';
import { isMemoryMode } from '../repositories';

export async function healthController(_req: Request, res: Response): Promise<void> {
  const env = getEnv();
  let databaseStatus: 'connected' | 'memory' | 'disconnected' = 'memory';
  if (resolveStorageDriver() === 'postgres') {
    try {
      const prisma = (await import('../repositories/index')).getPrismaClient();
      if (prisma) {
        await prisma.$queryRaw`SELECT 1`;
        databaseStatus = 'connected';
      }
    } catch {
      databaseStatus = isMemoryMode() ? 'memory' : 'disconnected';
    }
  }

  res.json({
    success: true,
    data: {
      status: 'ok',
      version: '1.0.0',
      storageDriver: resolveStorageDriver(),
      databaseStatus,
      aiProviderConfigured: OpenAIProvider.isConfigured(),
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      nodeEnv: env.NODE_ENV,
    },
  });
}
