import type { ApiResponse } from '@/types/api';

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, string>
  ) {
    super(message);
  }
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

interface RequestOptions {
  method?: Method;
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
  auth?: boolean;
  timeoutMs?: number;
}

function baseUrl(): string {
  // Uses Vite proxy when no explicit API URL is configured
  return (import.meta.env.VITE_API_URL as string | undefined) ?? '';
}

let onUnauthorized: (() => void) | null = null;

/** Registers a callback invoked on 401 responses (auto-logout). */
export function setUnauthorizedHandler(cb: (() => void) | null): void {
  onUnauthorized = cb;
}

function getStoredToken(): string | null {
  return localStorage.getItem('alp_token');
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem('alp_token', token);
  else localStorage.removeItem('alp_token');
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<{ data: T; meta?: { page: number; limit: number; total: number; totalPages: number } }> {
  const { method = 'GET', body, params, auth = true, timeoutMs = 45000 } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = new URL(baseUrl() + path, window.location.origin);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
      }
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (auth) {
      const token = getStoredToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    let payload: ApiResponse<T> | null = null;
    try {
      payload = (await res.json()) as ApiResponse<T>;
    } catch {
      payload = null;
    }

    if (res.status === 401 && auth) {
      onUnauthorized?.();
      throw new ApiRequestError(401, 'UNAUTHORIZED', 'פג תוקף ההתחברות. יש להתחבר מחדש.');
    }

    if (!res.ok || !payload || payload.success === false) {
      const err = payload && payload.success === false ? payload.error : null;
      throw new ApiRequestError(
        res.status,
        err?.code ?? 'UNKNOWN_ERROR',
        err?.message ?? 'שגיאה בלתי צפויה. נסו שוב מאוחר יותר.',
        err?.details
      );
    }

    return { data: payload.data, meta: payload.meta };
  } catch (e) {
    if (e instanceof ApiRequestError) throw e;
    if ((e as Error).name === 'AbortError') {
      throw new ApiRequestError(408, 'TIMEOUT', 'זמן הבקשה פג. נסו שוב מאוחר יותר.');
    }
    throw new ApiRequestError(0, 'NETWORK_ERROR', 'שגיאת רשת. בדקו את החיבור ונסו שוב.');
  } finally {
    clearTimeout(timer);
  }
}

/** Downloads a blob (e.g. CSV) with auth header, triggering a file save. */
export async function downloadFile(path: string, filename: string): Promise<void> {
  const token = getStoredToken();
  const res = await fetch(baseUrl() + path, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new ApiRequestError(res.status, 'EXPORT_FAILED', 'הייצוא נכשל. נסו שוב.');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
