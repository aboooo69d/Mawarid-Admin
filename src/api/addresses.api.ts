import { api } from './client';
import type { AddressResponse, ApiError, ApiResponse } from '@/types/api';
import { isValidUuid } from '@/utils/errors';

function assertUuid(id: string, label: string): void {
  if (!isValidUuid(id)) {
    const err: ApiError = { status: 400, code: 2000, message: `معرّف ${label} غير صالح` };
    throw err;
  }
}

export const addressesApi = {
  /**
   * D1 — GET /admin/users/{id}/addresses
   */
  listByUser: async (userId: string): Promise<AddressResponse[]> => {
    assertUuid(userId, 'المستخدم');
    const res = await api.get<ApiResponse<AddressResponse[]>>(`/admin/users/${userId}/addresses`);
    return res.data.data ?? [];
  },

  /**
   * D2 — GET /admin/users/{id}/addresses/default
   */
  getDefaultByUser: async (userId: string): Promise<AddressResponse> => {
    assertUuid(userId, 'المستخدم');
    const res = await api.get<ApiResponse<AddressResponse>>(
      `/admin/users/${userId}/addresses/default`,
    );
    return res.data.data!;
  },

  /**
   * D3 — GET /admin/addresses/{address_id}
   */
  getById: async (addressId: string): Promise<AddressResponse> => {
    assertUuid(addressId, 'العنوان');
    const res = await api.get<ApiResponse<AddressResponse>>(`/admin/addresses/${addressId}`);
    return res.data.data!;
  },
};
