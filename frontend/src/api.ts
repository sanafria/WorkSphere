import { useQuery } from '@tanstack/react-query';

const BASE = process.env.EXPO_PUBLIC_API_URL;

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setToken = (t: string | null) => { token = t; };
export const getToken = () => token;
export const API_BASE = BASE as string;
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  const sentToken = token;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: opts.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(sentToken ? { Authorization: `Bearer ${sentToken}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError('Unable to reach WorkSphere server. Check your connection.', 0);
  }
  const json: any = await res.json().catch(() => ({}));
  if (res.status === 401 && sentToken && sentToken === token && path !== '/auth/login') onUnauthorized?.();
  if (!res.ok || json.success === false) {
    throw new ApiError(json.message || json.error || `Request failed (${res.status})`, res.status);
  }
  return json as T;
}

/** GET + cache. Returns `data` field of the API envelope. */
export function useApi<T = any>(path: string | null, select?: (json: any) => T) {
  // Cache the raw envelope per path; apply transforms via react-query `select` so
  // different consumers of the same path don't overwrite each other's data shape.
  return useQuery<any, Error, T>({
    queryKey: [path],
    enabled: !!path,
    queryFn: () => api(path as string),
    select: (json: any) => (select ? select(json) : (json.data as T)),
  });
}
