import { api } from './client';
import type {
  ApiError,
  ApiResponse,
  UserDetailResponse,
  UserResponseBase,
} from '@/types/api';
import { validatePassword, validateYemeniPhone } from '@/utils/errors';

export interface LoginPayload {
  phone: string;
  password: string;
  turnstileToken?: string;
}

/**
 * Extracts normalized role/user-type string from backend user payload.
 */
export function extractUserRole(
  user: Partial<UserDetailResponse> | Record<string, unknown> | null | undefined,
): string {
  if (!user || typeof user !== 'object') {
    return '';
  }
  const record = user as Record<string, unknown>;
  const rawRole = record.role_name ?? record.user_type ?? record.type ?? record.role;
  return typeof rawRole === 'string' ? rawRole.trim().toLowerCase() : '';
}

/**
 * Strictly checks whether a backend user object belongs to an Admin account.
 * Rejects any consumer/provider profile or any non-'admin' role.
 */
export function isAdminUser(
  user: Partial<UserDetailResponse> | null | undefined,
): user is UserDetailResponse {
  if (!user || !user.id) {
    return false;
  }
  if (user.consumer || user.provider) {
    return false;
  }
  return extractUserRole(user) === 'admin';
}

function createNotAdminError(): ApiError {
  return {
    status: 403,
    code: 1107,
    message: 'غير مصرح لك بدخول لوحة التحكم — هذا الحساب ليس مسؤول نظام (Admin)',
  };
}

async function safeLogout(): Promise<void> {
  try {
    await api.post('/auth/logout');
  } catch {
    // Ignore logout cleanup errors
  }
}

export const authApi = {
  /**
   * A1 — POST /auth/login
   * Sends credentials + cf-turnstile-response header.
   * Strictly verifies that the user returned from backend (and session /auth/me) is 'admin'.
   * Immediately destroys session via POST /auth/logout if the user is not an admin.
   */
  async login({ phone, password, turnstileToken }: LoginPayload): Promise<UserDetailResponse> {
    const phoneCheck = validateYemeniPhone(phone);
    if (!phoneCheck.valid) {
      const err: ApiError = { status: 400, code: 2000, message: phoneCheck.error! };
      throw err;
    }

    const passwordCheck = validatePassword(password);
    if (!passwordCheck.valid) {
      const err: ApiError = { status: 400, code: 2000, message: passwordCheck.error! };
      throw err;
    }

    const headers: Record<string, string> = {};
    if (turnstileToken) {
      headers['cf-turnstile-response'] = turnstileToken;
    }

    const res = await api.post<ApiResponse<UserResponseBase>>(
      '/auth/login',
      { phone: phone.trim(), password },
      { headers },
    );

    const loginUser = res.data?.data;
    if (!loginUser) {
      const err: ApiError = {
        status: 500,
        code: 5000,
        message: 'لم يتم استلام بيانات المستخدم من الخادم',
      };
      throw err;
    }

    // 1. Immediate check on login response if role/type is provided
    const loginRole = extractUserRole(loginUser);
    if (loginRole && loginRole !== 'admin') {
      await safeLogout();
      throw createNotAdminError();
    }

    // 2. Confirm active session and full user profile via GET /auth/me when available
    try {
      const meRes = await api.get<ApiResponse<UserDetailResponse>>('/auth/me');
      const meUser = meRes.data?.data;
      if (meUser) {
        if (!isAdminUser(meUser)) {
          await safeLogout();
          throw createNotAdminError();
        }
        return { ...meUser, role_name: 'admin' };
      }
    } catch (err: unknown) {
      // Re-throw if we just threw NotAdmin (1107)
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as ApiError).code === 1107
      ) {
        throw err;
      }
      // If /auth/me failed and login response did not explicitly confirm admin, reject access
      if (!isAdminUser(loginUser)) {
        await safeLogout();
        throw createNotAdminError();
      }
    }

    // 3. Final guard: loginUser itself must be confirmed admin
    if (!isAdminUser(loginUser)) {
      await safeLogout();
      throw createNotAdminError();
    }

    return { ...loginUser, role_name: 'admin' };
  },

  /**
   * A2 — GET /auth/me
   * Verifies current session user and ensures role is 'admin'.
   */
  async me(): Promise<UserDetailResponse> {
    const res = await api.get<ApiResponse<UserDetailResponse>>('/auth/me');
    const user = res.data?.data;
    if (!user) {
      const err: ApiError = { status: 401, code: 1106, message: 'not logged in' };
      throw err;
    }
    if (!isAdminUser(user)) {
      await safeLogout();
      throw createNotAdminError();
    }
    return { ...user, role_name: 'admin' };
  },

  /**
   * A3 — POST /auth/logout
   */
  async logout(): Promise<void> {
    await api.post<ApiResponse<unknown>>('/auth/logout');
  },
};
