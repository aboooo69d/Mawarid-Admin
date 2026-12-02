import { api } from './client';
import type {
  ApiError,
  ApiResponse,
  StockListParams,
  StockResponse,
  StockTypeResponse,
} from '@/types/api';
import { isValidUuid } from '@/utils/errors';

export const stocksApi = {
  /**
   * S1 — GET /stocks/types (admin receives all stock types)
   */
  listTypes: async (): Promise<StockTypeResponse[]> => {
    const res = await api.get<ApiResponse<StockTypeResponse[]>>('/stocks/types');
    return res.data.data ?? [];
  },

  /**
   * S2 — GET /stocks/{stock_id}
   */
  detail: async (stockId: string): Promise<StockResponse> => {
    if (!isValidUuid(stockId)) {
      const err: ApiError = { status: 400, code: 2000, message: 'معرّف المخزون غير صالح' };
      throw err;
    }
    const res = await api.get<ApiResponse<StockResponse>>(`/stocks/${stockId}`);
    return res.data.data!;
  },

  /**
   * S3 — GET /stocks (public list with filters; uses page_size instead of per_page)
   */
  list: async (params: StockListParams = {}): Promise<ApiResponse<StockResponse[]>> => {
    const query: Record<string, string | number | boolean> = {
      page: Math.max(1, Math.floor(params.page ?? 1)),
      page_size: Math.min(100, Math.max(1, Math.floor(params.page_size ?? 10))),
    };

    if (params.name?.trim()) {
      query.name = params.name.trim();
    }
    if (params.stock_type?.trim()) {
      query.stock_type = params.stock_type.trim();
    }
    if (typeof params.stock_type_id === 'number' && !Number.isNaN(params.stock_type_id)) {
      query.stock_type_id = params.stock_type_id;
    }
    if (typeof params.in_stock === 'boolean') {
      query.in_stock = params.in_stock;
    }
    if (
      typeof params.lat === 'number' &&
      !Number.isNaN(params.lat) &&
      typeof params.lng === 'number' &&
      !Number.isNaN(params.lng)
    ) {
      query.lat = params.lat;
      query.lng = params.lng;
      if (typeof params.max_distance === 'number' && !Number.isNaN(params.max_distance)) {
        query.max_distance = params.max_distance;
      }
    }

    const res = await api.get<ApiResponse<StockResponse[]>>('/stocks', { params: query });
    return res.data;
  },
};
