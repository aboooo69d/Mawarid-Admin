export type UserStatus = 'pending' | 'docs' | 'active' | 'rejected' | 'suspended';
export type UserFileType = 'id_image' | 'business_file';
export type UserAction = 'accept' | 'block';

export interface ApiError {
  status: number;
  code: number;
  message: string;
}

export interface Meta {
  page?: number;
  per_page?: number;
  page_size?: number;
  total?: number;
  total_pages?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: Meta;
}

export interface UserResponseBase {
  id: string;
  phone: string;
  is_verified: boolean;
  status: UserStatus;
  role_id: number;
  role_name?: string;
  created_at: string;
  updated_at: string;
}

export interface ProviderTypeResponse {
  id: number;
  name: string;
  slug: string;
}

export interface ProviderInfo {
  name: string;
  description: string;
  start_at: string;
  end_at: string;
  provider_type_id: number;
  provider_type: ProviderTypeResponse;
}

export interface ConsumerInfo {
  name: string;
  id_number: string;
  /** Storage key of encrypted object — NEVER render directly as img/link src */
  id_image?: string;
  /** Decrypted file endpoint path (use via blob fetch with credentials) */
  id_image_url?: string;
  is_driver: boolean;
  vehicle_number?: string;
  vehicle_type?: string;
  is_home: boolean;
  family_count?: number;
  is_business: boolean;
  business_name?: string;
  /** Storage key of encrypted object — NEVER render directly as link href */
  business_file?: string;
  /** Decrypted file endpoint path (use via blob fetch with credentials) */
  business_file_url?: string;
}

export interface UserDetailResponse extends UserResponseBase {
  provider?: ProviderInfo;
  consumer?: ConsumerInfo;
}

export interface UserImage {
  content_type: string;
  size: number;
  data_uri: string;
}

export interface UserWithImagesResponse extends UserDetailResponse {
  images: {
    id_image?: UserImage;
    business_file?: UserImage;
  };
}

export interface GeoLocation {
  lat: number;
  lng: number;
}

export interface AddressResponse {
  id: string;
  user_id: string;
  title: string;
  description: string;
  location: GeoLocation;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface StockTypeResponse {
  id: number;
  name: string;
  slug: string;
  provider_type_id: number;
}

export interface UnitResponse {
  id: number;
  name: string;
  rate: number;
  price: number;
  is_main: boolean;
}

export interface UnitBalance {
  unit_id: number;
  unit: string;
  amount: number;
}

export interface StockResponse {
  id: string;
  available: number;
  pending_orders: number;
  completed_orders: number;
  address: string;
  location: GeoLocation;
  units: UnitResponse[];
  balances: UnitBalance[];
  type: StockTypeResponse;
  stock_details: Record<string, unknown>;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface StockListParams {
  name?: string;
  stock_type?: string;
  stock_type_id?: number;
  in_stock?: boolean;
  lat?: number;
  lng?: number;
  max_distance?: number;
  page?: number;
  page_size?: number;
}
