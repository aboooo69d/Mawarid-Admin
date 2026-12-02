import axios from 'axios';
import type { ApiError } from '@/types/api';

function resolveApiBaseUrl(): string {
  // Default to same-origin '/api/v1' (proxied by Vite in dev and Vercel rewrites in prod)
  // to prevent cross-origin CORS blocks and third-party HttpOnly cookie issues.
  const useDirect = (import.meta.env.VITE_USE_DIRECT_API as string | undefined) === 'true';
  if (!useDirect) {
    return '/api/v1';
  }

  const envUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (!envUrl || envUrl.startsWith('/')) {
    return '/api/v1';
  }
  const trimmed = envUrl.replace(/\/+$/, '');
  if (trimmed.endsWith('/api/v1')) {
    return trimmed;
  }
  return `${trimmed}/api/v1`;
}

export const API_BASE_URL = resolveApiBaseUrl();

export const AUTH_EXPIRED_EVENT = 'nova:session_expired';
export const AUTH_FORBIDDEN_EVENT = 'nova:forbidden';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

async function extractApiError(err: unknown): Promise<ApiError> {
  if (axios.isAxiosError(err)) {
    const httpStatus = err.response?.status ?? 0;
    const responseData = err.response?.data;

    // Handle Blob error responses (e.g. GET /admin/users/{id}/files/{file_type} returning 404 JSON)
    if (typeof Blob !== 'undefined' && responseData instanceof Blob) {
      try {
        const text = await responseData.text();
        const parsed = JSON.parse(text) as { error?: Partial<ApiError> };
        if (parsed?.error) {
          return {
            status: parsed.error.status ?? httpStatus,
            code: parsed.error.code ?? 0,
            message: parsed.error.message ?? 'request failed',
          };
        }
      } catch {
        // Ignore JSON parse error on non-JSON blob
      }
    }

    const envelopeError = (responseData as { error?: Partial<ApiError> } | undefined)?.error;
    if (envelopeError) {
      return {
        status: envelopeError.status ?? httpStatus,
        code: envelopeError.code ?? 0,
        message: envelopeError.message ?? err.message ?? 'request failed',
      };
    }

    return {
      status: httpStatus,
      code: httpStatus === 429 ? 1205 : httpStatus >= 500 ? 5000 : 0,
      message: err.message || 'network error',
    };
  }

  if (err instanceof Error) {
    return { status: 0, code: 0, message: err.message };
  }

  return { status: 0, code: 0, message: 'network error' };
}

api.interceptors.response.use(
  (response) => response,
  async (err) => {
    const apiError = await extractApiError(err);
    const reqUrl = axios.isAxiosError(err) ? err.config?.url ?? '' : '';
    const isAuthProbe = reqUrl.includes('/auth/me') || reqUrl.includes('/auth/login');

    if (apiError.code === 1106) {
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
      if (!isAuthProbe && !window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    } else if (apiError.code === 1107) {
      window.dispatchEvent(new CustomEvent(AUTH_FORBIDDEN_EVENT));
      if (
        !isAuthProbe &&
        !window.location.pathname.startsWith('/login') &&
        !window.location.pathname.startsWith('/forbidden')
      ) {
        window.location.href = '/forbidden';
      }
    }

    return Promise.reject(apiError);
  },
);
