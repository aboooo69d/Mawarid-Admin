import { api } from './client';
import type { ApiError, ApiResponse, ProviderTypeResponse } from '@/types/api';

export interface CreateProviderTypePayload {
  name: string;
  slug: string;
}

export const providerTypesApi = {
  /**
   * P1 — GET /provider-types (public)
   */
  list: async (): Promise<ProviderTypeResponse[]> => {
    const res = await api.get<ApiResponse<ProviderTypeResponse[]>>('/provider-types');
    return res.data.data ?? [];
  },

  /**
   * P2 — POST /admin/provider-types
   * Rules: name 2–100 chars, slug 2–50 chars (server lower-cases it).
   */
  create: async ({ name, slug }: CreateProviderTypePayload): Promise<ProviderTypeResponse> => {
    const cleanName = name.trim();
    const cleanSlug = slug.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 100) {
      const err: ApiError = {
        status: 400,
        code: 2000,
        message: 'يجب أن يتراوح اسم نوع المزود بين حرفين و100 حرف',
      };
      throw err;
    }

    if (cleanSlug.length < 2 || cleanSlug.length > 50) {
      const err: ApiError = {
        status: 400,
        code: 2000,
        message: 'يجب أن يتراوح المعرّف النصي (Slug) بين حرفين و50 حرفاً',
      };
      throw err;
    }

    const res = await api.post<ApiResponse<ProviderTypeResponse>>('/admin/provider-types', {
      name: cleanName,
      slug: cleanSlug,
    });

    return res.data.data!;
  },
};
