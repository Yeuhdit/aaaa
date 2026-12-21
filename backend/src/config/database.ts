import { getEnv } from './env';

export type StorageDriver = 'postgres' | 'memory';

let resolvedDriver: StorageDriver | null = null;

/**
 * Dual-mode storage resolver.
 * - Explicit STORAGE_DRIVER always wins (production may override to memory only deliberately).
 * - Otherwise: postgres when DATABASE_URL is set, memory otherwise (non-production only).
 * In production without DATABASE_URL the env loader already fails fast.
 */
export function resolveStorageDriver(): StorageDriver {
  if (resolvedDriver) return resolvedDriver;
  const env = getEnv();
  const explicit = process.env.STORAGE_DRIVER as StorageDriver | undefined;
  if (explicit === 'memory') {
    if (env.NODE_ENV === 'production') {
      // Allowed only when explicitly overridden; warn loudly.
      console.warn(
        '[storage] STORAGE_DRIVER=memory in production — data will NOT persist. Set DATABASE_URL for persistence.'
      );
    }
    resolvedDriver = 'memory';
  } else if (explicit === 'postgres') {
    resolvedDriver = 'postgres';
  } else {
    resolvedDriver = env.DATABASE_URL ? 'postgres' : 'memory';
  }
  return resolvedDriver;
}

export function setResolvedDriver(driver: StorageDriver): void {
  resolvedDriver = driver;
}

/** True when the resolved driver cannot actually reach PostgreSQL. */
export function isMemoryMode(): boolean {
  return resolveStorageDriver() === 'memory';
}
