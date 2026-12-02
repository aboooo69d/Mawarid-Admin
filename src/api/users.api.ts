import { api } from './client';
import type {
  ApiError,
  ApiResponse,
  UserAction,
  UserDetailResponse,
  UserFileType,
  UserResponseBase,
  UserStatus,
  UserWithImagesResponse,
} from '@/types/api';
import { isValidUuid } from '@/utils/errors';

const VALID_STATUSES: ReadonlySet<UserStatus> = new Set([
  'pending',
  'docs',
  'active',
  'rejected',
  'suspended',
]);

const VALID_ACTIONS: ReadonlySet<UserAction> = new Set(['accept', 'block']);
const VALID_FILE_TYPES: ReadonlySet<UserFileType> = new Set(['id_image', 'business_file']);

function assertUuid(id: string): void {
  if (!isValidUuid(id)) {
    const err: ApiError = { status: 400, code: 2000, message: 'معرّف المستخدم غير صالح (UUID)' };
    throw err;
  }
}

export interface ListUsersParams {
  status?: UserStatus;
  page?: number;
  per_page?: number;
}

export const usersApi = {
  /**
   * U1 — GET /admin/users
   * Validates query params client-side to prevent backend 500s on invalid inputs.
   */
  list: async (params: ListUsersParams = {}): Promise<ApiResponse<UserResponseBase[]>> => {
    const status: UserStatus =
      params.status && VALID_STATUSES.has(params.status) ? params.status : 'pending';
    const page = Math.max(1, Math.floor(params.page ?? 1));
    const per_page = Math.min(100, Math.max(1, Math.floor(params.per_page ?? 10)));

    const res = await api.get<ApiResponse<UserResponseBase[]>>('/admin/users', {
      params: { status, page, per_page },
    });
    return res.data;
  },

  /**
   * U2 — GET /admin/users/{id}
   */
  detail: async (id: string): Promise<UserDetailResponse> => {
    assertUuid(id);
    const res = await api.get<ApiResponse<UserDetailResponse>>(`/admin/users/${id}`);
    return res.data.data!;
  },

  /**
   * U3 — GET /admin/users/{id}/with-images
   * Returns user detail + decrypted base64 data URIs inline.
   */
  detailWithImages: async (id: string): Promise<UserWithImagesResponse> => {
    assertUuid(id);
    const res = await api.get<ApiResponse<UserWithImagesResponse>>(
      `/admin/users/${id}/with-images`,
    );
    return res.data.data!;
  },

  /**
   * U4 — GET /admin/users/{id}/files/{file_type}
   * Streams decrypted file as Blob and creates an object URL (caller must revoke on unmount).
   */
  fileBlobUrl: async (
    id: string,
    type: UserFileType,
  ): Promise<{ url: string; contentType: string; size: number }> => {
    assertUuid(id);
    if (!VALID_FILE_TYPES.has(type)) {
      const err: ApiError = { status: 400, code: 2000, message: 'نوع الملف غير صالح' };
      throw err;
    }
    const res = await api.get<Blob>(`/admin/users/${id}/files/${type}`, {
      responseType: 'blob',
    });
    const contentType = res.data.type || (res.headers['content-type'] as string) || 'application/octet-stream';
    return {
      url: URL.createObjectURL(res.data),
      contentType,
      size: res.data.size,
    };
  },

  /**
   * U5 — PATCH /admin/users/{id}/status
   * Strictly sends 'accept' or 'block'.
   */
  changeStatus: async (id: string, action: UserAction): Promise<UserResponseBase> => {
    assertUuid(id);
    if (!VALID_ACTIONS.has(action)) {
      const err: ApiError = { status: 400, code: 2000, message: 'إجراء الحالة غير صالح' };
      throw err;
    }
    const res = await api.patch<ApiResponse<UserResponseBase>>(`/admin/users/${id}/status`, {
      action,
    });
    return res.data.data!;
  },
};
