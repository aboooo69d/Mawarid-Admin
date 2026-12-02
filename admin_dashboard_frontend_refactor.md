# Admin Dashboard — Frontend Refactor Guide (Nova API)

> **Scope:** every endpoint the admin dashboard can call, the exact request/response shapes,
> and a recommended frontend structure (API client, types, pages) for the refactor.
>
> **Base URL:** `/api/v1` · **Auth:** cookie session (`session`, HttpOnly) · **Role required:** `admin`

---

## 1. Ground rules

### 1.1 Session / cookies
- Log in with `POST /auth/login`; the server sets an encrypted `HttpOnly` cookie named `session`.
- Every request must send cookies:
  - Axios: `withCredentials: true`
  - fetch: `credentials: 'include'`
- CORS currently allows origin `http://localhost:5173` with credentials.
- All `/admin/*` routes run two middlewares:
  1. `SessionHandler` → no/invalid session → `401` code `1106`
  2. `RequireRole("admin")` → logged in but not admin → `403` code `1107`

### 1.2 Response envelope
```jsonc
// success
{ "success": true, "data": { /* ... */ }, "meta": { "page": 1, "per_page": 10, "total": 45, "total_pages": 5 } }
// error
{ "success": false, "error": { "status": 404, "code": 1000, "message": "user not found" } }
```
- `meta` only appears on paginated list endpoints.
- **Exception:** `GET /admin/users/{id}/files/{file_type}` returns raw binary (not JSON) on success; errors are still the JSON envelope.

### 1.3 Rate limit
Global IP limit: **100 requests / minute** (`429` code `1205` when exceeded). Avoid polling loops.

---

## 2. Endpoint index

| # | Method | Path | Purpose |
|---|---|---|---|
| A1 | POST | `/auth/login` | Admin login (sets session cookie) |
| A2 | GET | `/auth/me` | Current session user (route guard) |
| A3 | POST | `/auth/logout` | Destroy session |
| U1 | GET | `/admin/users` | Paginated users by status |
| U2 | GET | `/admin/users/{id}` | User detail (+ file URLs) |
| U3 | GET | `/admin/users/{id}/with-images` | **NEW** — User detail + decrypted images inline (base64) |
| U4 | GET | `/admin/users/{id}/files/{file_type}` | **NEW** — Stream one decrypted file (image/PDF) |
| U5 | PATCH | `/admin/users/{id}/status` | Accept / block a user |
| P1 | GET | `/provider-types` | List provider types (public) |
| P2 | POST | `/admin/provider-types` | Create provider type |
| D1 | GET | `/admin/users/{id}/addresses` | List a user's addresses |
| D2 | GET | `/admin/users/{id}/addresses/default` | A user's default address |
| D3 | GET | `/admin/addresses/{address_id}` | Address by ID |
| S1 | GET | `/stocks/types` | All stock types (admin sees all) |
| S2 | GET | `/stocks/{stock_id}` | Stock detail |
| S3 | GET | `/stocks` | Public stock list with filters (no auth) |

---

## 3. Auth

### A1 — `POST /auth/login`
Headers: `Content-Type: application/json`, `cf-turnstile-response: <token>` (required when Turnstile is enabled on the server).

```json
{ "phone": "771234567", "password": "secret123" }
```
| Field | Rules |
|---|---|
| `phone` | required, Yemeni phone format |
| `password` | required, 8–255 chars |

**200** → `data: UserResponseBase` (see §8). Check `data.role_name === "admin"` before routing into the dashboard; a non-admin login succeeds but every `/admin/*` call will return `403`.

Errors: `400` (`2000` body invalid / `1105` turnstile), `401` `1100` wrong credentials, `403` `1101`/`1102` not active / not verified, `404` `1002` account not found.

### A2 — `GET /auth/me`
**200** → `data: UserDetailResponse`. Use on app boot / route guard. `401 1106` → redirect to login.

### A3 — `POST /auth/logout`
**200** → `{ "success": true }`. Clear all cached client state afterwards.

---

## 4. Users

### User statuses
| `status` | Meaning |
|---|---|
| `pending` | New registration awaiting review (**default filter**) |
| `docs` | Waiting for / reviewing documents |
| `active` | Accepted |
| `rejected` | Rejected / blocked |
| `suspended` | Suspended |

### U1 — `GET /admin/users`
Query:
| Param | Type | Default | Rules |
|---|---|---|---|
| `status` | string | `pending` | one of the statuses above |
| `page` | int | `1` | ≥ 1 |
| `per_page` | int | `10` | 1–100 |

**200**
```json
{
  "success": true,
  "data": [
    {
      "id": "6f1c…", "phone": "771234567", "is_verified": true, "status": "pending",
      "role_id": 3, "role_name": "consumer",
      "created_at": "2026-11-30T10:00:00Z", "updated_at": "2026-11-30T10:00:00Z"
    }
  ],
  "meta": { "page": 1, "per_page": 10, "total": 1, "total_pages": 1 }
}
```
> The list does **not** include provider/consumer profile or images — open the detail (U2/U3) for that.
> Errors: invalid query values currently surface as `500` — validate on the client.

### U2 — `GET /admin/users/{id}`
**200** → `data: UserDetailResponse`. Exactly one of `provider` / `consumer` is present.

```json
{
  "success": true,
  "data": {
    "id": "6f1c…", "phone": "771234567", "is_verified": true, "status": "pending",
    "role_id": 3, "role_name": "consumer",
    "created_at": "2026-11-30T10:00:00Z", "updated_at": "2026-11-30T10:00:00Z",
    "consumer": {
      "name": "Ahmed Ali Saleh",
      "id_number": "0123456789",
      "id_image": "consumers/id/1b2c….jpg.enc",
      "id_image_url": "/api/v1/admin/users/6f1c…/files/id_image",
      "is_driver": false,
      "is_home": true, "family_count": 5,
      "is_business": true, "business_name": "Ali Shop",
      "business_file": "consumers/business/9a8b….pdf.enc",
      "business_file_url": "/api/v1/admin/users/6f1c…/files/business_file"
    }
  }
}
```
- `id_image` / `business_file` are **storage keys of encrypted objects** — never use them as `src`.
- **NEW:** `id_image_url` / `business_file_url` are API paths to the decrypted file (U4). Omitted when no file exists.

Provider shape:
```json
"provider": {
  "name": "Water Station Co", "description": "…",
  "start_at": "2026-01-01T06:00:00Z", "end_at": "2026-01-01T22:00:00Z",
  "provider_type_id": 1,
  "provider_type": { "id": 1, "name": "Water Delivery", "slug": "water-delivery" }
}
```
Errors: `400 2000` id is not a UUID, `404 1000` user not found.

### U3 — `GET /admin/users/{id}/with-images` (NEW)
User info **with its images** in one call. Same body as U2 plus an `images` object:

```json
{
  "success": true,
  "data": {
    "id": "6f1c…", "status": "pending", "role_name": "consumer", "…": "…",
    "consumer": { "name": "Ahmed Ali Saleh", "id_image_url": "/api/v1/admin/users/6f1c…/files/id_image", "…": "…" },
    "images": {
      "id_image": {
        "content_type": "image/jpeg",
        "size": 184233,
        "data_uri": "data:image/jpeg;base64,/9j/4AAQSkZJRg…"
      },
      "business_file": {
        "content_type": "application/pdf",
        "size": 402112,
        "data_uri": "data:application/pdf;base64,JVBERi0x…"
      }
    }
  }
}
```
- `images` is always present; its keys are omitted when the user has no such file (providers → `"images": {}`).
- `data_uri` can be used directly: `<img :src="images.id_image.data_uri">`. For PDFs, render in `<iframe>`/`<embed>` or offer a download.
- Payload can be large (files up to 5 MB each, +33 % base64). Use it for the **review/detail page**, not lists.

Errors: `400 2000`, `404 1000`, `500` if a stored file can't be decrypted.

### U4 — `GET /admin/users/{id}/files/{file_type}` (NEW)
Streams one decrypted file. `file_type` ∈ `id_image` | `business_file`.

Success: `200`, body = raw bytes, headers:
- `Content-Type`: `image/jpeg` | `image/png` | `image/webp` | `application/pdf`
- `Cache-Control: private, no-store`, `Content-Disposition: inline`, `X-Content-Type-Options: nosniff`

Errors (JSON envelope): `400 2000` bad UUID or invalid `file_type`, `404 1000` user not found, `404 1404` user has no such file.

**Why not `<img src={url}>` directly?** The session cookie must be sent. That only works if the API is same-site with the dashboard. The safe, always-working approach is fetch → blob URL:

```ts
export async function fetchUserFileUrl(userId: string, type: 'id_image' | 'business_file') {
  const res = await api.get(`/admin/users/${userId}/files/${type}`, { responseType: 'blob' });
  return URL.createObjectURL(res.data); // remember URL.revokeObjectURL() on unmount
}
```

**U3 vs U4:** U3 = one request, simple, heavier JSON. U4 = lazy/parallel loading, browser-friendly binary, lower memory. Recommended: U2 + U4 on the detail page; U3 when you need everything at once (e.g. print/review modal).

### U5 — `PATCH /admin/users/{id}/status`
```json
{ "action": "accept" }   // → status "active"
{ "action": "block" }    // → status "rejected"
```
**200** → `data: UserResponseBase` with the new `status`.
Errors: `400 2000` invalid id, `404 1000`, `409 1302` user already has that status.
> A missing/invalid `action` currently returns `500` (binding error not mapped) — only send `accept` / `block`.

---

## 5. Provider types

### P1 — `GET /provider-types` (public)
**200** → `data: ProviderTypeResponse[]` — `[{ "id": 1, "name": "Water Delivery", "slug": "water-delivery" }]`

### P2 — `POST /admin/provider-types`
```json
{ "name": "Water Delivery", "slug": "water-delivery" }
```
| Field | Rules |
|---|---|
| `name` | required, 2–100 chars, unique (case-insensitive) |
| `slug` | required, 2–50 chars, unique; server lower-cases it |

**200** → `data: ProviderTypeResponse`. Errors: `400 2000`, `409 1004` name or slug exists.

---

## 6. Addresses (read-only for admin)

`AddressResponse`:
```json
{
  "id": "a1…", "user_id": "6f1c…", "title": "Home", "description": "Near the mosque",
  "location": { "lat": 15.3694, "lng": 44.1910 }, "is_default": true,
  "created_at": "…", "updated_at": "…"
}
```

| Endpoint | 200 data | Errors |
|---|---|---|
| D1 `GET /admin/users/{id}/addresses` | `AddressResponse[]` (may be `[]`) | `400` |
| D2 `GET /admin/users/{id}/addresses/default` | `AddressResponse` | `404 1700` |
| D3 `GET /admin/addresses/{address_id}` | `AddressResponse` | `404 1700` |

---

## 7. Stocks (admin-accessible)

### S1 — `GET /stocks/types`
**200** → `data: StockTypeResponse[]` — `{ id, name, slug, provider_type_id }`. Admin receives **all** types.

### S2 — `GET /stocks/{stock_id}`
**200** → `data: StockResponse`
```json
{
  "id": "…", "available": 120.5, "pending_orders": 2, "completed_orders": 14,
  "address": "Sana'a, Hadda St.", "location": { "lat": 15.33, "lng": 44.2 },
  "units": [{ "id": 1, "name": "Liter", "rate": 1, "price": 5, "is_main": true }],
  "balances": [{ "unit_id": 1, "unit": "Liter", "amount": 120.5 }],
  "type": { "id": 2, "name": "Water", "slug": "water", "provider_type_id": 1 },
  "stock_details": {}, "user_id": "…", "created_at": "…", "updated_at": "…"
}
```
Errors: `400`, `404 1600`.

### S3 — `GET /stocks` (public)
Query: `name`, `stock_type`, `stock_type_id`, `in_stock`, `lat`, `lng`, `max_distance` (needs lat+lng), `page` (default 1), `page_size` (default 10, max 100).
**200** → `data: StockResponse[]` + `meta`.
> Note: this endpoint uses `page_size`, while `/admin/users` uses `per_page`.

---

## 8. TypeScript types

```ts
export type UserStatus = 'pending' | 'docs' | 'active' | 'rejected' | 'suspended';
export type UserFileType = 'id_image' | 'business_file';

export interface ApiError { status: number; code: number; message: string }
export interface Meta { page?: number; per_page?: number; total?: number; total_pages?: number }
export interface ApiResponse<T> { success: boolean; data?: T; error?: ApiError; meta?: Meta }

export interface UserResponseBase {
  id: string; phone: string; is_verified: boolean; status: UserStatus;
  role_id: number; role_name?: string; created_at: string; updated_at: string;
}

export interface ProviderTypeResponse { id: number; name: string; slug: string }

export interface ProviderInfo {
  name: string; description: string; start_at: string; end_at: string;
  provider_type_id: number; provider_type: ProviderTypeResponse;
}

export interface ConsumerInfo {
  name: string; id_number: string;
  id_image?: string;          // storage key — do not render
  id_image_url?: string;      // NEW
  is_driver: boolean; vehicle_number?: string; vehicle_type?: string;
  is_home: boolean; family_count?: number;
  is_business: boolean; business_name?: string;
  business_file?: string;     // storage key — do not render
  business_file_url?: string; // NEW
}

export interface UserDetailResponse extends UserResponseBase {
  provider?: ProviderInfo;
  consumer?: ConsumerInfo;
}

export interface UserImage { content_type: string; size: number; data_uri: string }
export interface UserWithImagesResponse extends UserDetailResponse {
  images: { id_image?: UserImage; business_file?: UserImage };
}

export interface AddressResponse {
  id: string; user_id: string; title: string; description: string;
  location: { lat: number; lng: number }; is_default: boolean;
  created_at: string; updated_at: string;
}

export interface StockTypeResponse { id: number; name: string; slug: string; provider_type_id: number }
export interface UnitResponse { id: number; name: string; rate: number; price: number; is_main: boolean }
export interface UnitBalance { unit_id: number; unit: string; amount: number }
export interface StockResponse {
  id: string; available: number; pending_orders: number; completed_orders: number;
  address: string; location: { lat: number; lng: number };
  units: UnitResponse[]; balances: UnitBalance[]; type: StockTypeResponse;
  stock_details: Record<string, unknown>; user_id: string; created_at: string; updated_at: string;
}
```

---

## 9. Recommended frontend structure

```
src/
  api/
    client.ts          # axios instance: baseURL '/api/v1', withCredentials, error interceptor
    auth.api.ts        # login, me, logout
    users.api.ts       # list, detail, detailWithImages, fileBlobUrl, changeStatus
    providerTypes.api.ts
    addresses.api.ts
    stocks.api.ts
  types/api.ts         # §8
  features/
    auth/              # LoginPage, useSession guard
    users/             # UsersListPage (status tabs + pagination), UserDetailPage, UserDocuments
    provider-types/    # list + create form
  utils/errors.ts      # code → message map (§10)
```

### client.ts
```ts
import axios from 'axios';

export const api = axios.create({ baseURL: '/api/v1', withCredentials: true });

api.interceptors.response.use(
  (r) => r,
  (err) => {
    const e = err.response?.data?.error;
    if (e?.code === 1106) window.location.href = '/login';        // session expired
    if (e?.code === 1107) window.location.href = '/forbidden';    // not admin
    return Promise.reject(e ?? { status: 0, code: 0, message: 'network error' });
  },
);
```

### users.api.ts
```ts
import { api } from './client';
import type { ApiResponse, UserResponseBase, UserDetailResponse, UserWithImagesResponse, UserStatus, UserFileType } from '@/types/api';

export const usersApi = {
  list: (p: { status?: UserStatus; page?: number; per_page?: number } = {}) =>
    api.get<ApiResponse<UserResponseBase[]>>('/admin/users', { params: p }).then((r) => r.data),

  detail: (id: string) =>
    api.get<ApiResponse<UserDetailResponse>>(`/admin/users/${id}`).then((r) => r.data.data!),

  detailWithImages: (id: string) =>
    api.get<ApiResponse<UserWithImagesResponse>>(`/admin/users/${id}/with-images`).then((r) => r.data.data!),

  fileBlobUrl: async (id: string, type: UserFileType) => {
    const r = await api.get<Blob>(`/admin/users/${id}/files/${type}`, { responseType: 'blob' });
    return { url: URL.createObjectURL(r.data), contentType: r.data.type };
  },

  changeStatus: (id: string, action: 'accept' | 'block') =>
    api.patch<ApiResponse<UserResponseBase>>(`/admin/users/${id}/status`, { action }).then((r) => r.data.data!),
};
```

### Page flow
1. **Login** → A1 → if `role_name !== 'admin'` show error and call A3.
2. **Guard** → A2 on boot; cache the user.
3. **Users list** → U1 with status tabs (`pending` default) and pagination from `meta`.
4. **User detail** → U2; if `consumer.id_image_url` exists, load via U4 (blob URL) — or use U3 for one-shot. Show provider block when `provider` exists. Show addresses via D1.
5. **Accept/Block** buttons → U5 → update row/status locally; handle `409` gracefully ("already in this status").
6. **Provider types** → P1 list, P2 create (handle `409 1004`).

---

## 10. Error codes used by admin screens

| Code | HTTP | Meaning |
|---|---|---|
| 1000 | 404 | User not found |
| 1002 | 404 | Account (phone) not found |
| 1004 | 409 | Provider type name/slug exists |
| 1100 | 401 | Invalid credentials |
| 1101 | 403 | Account not active |
| 1102 | 403 | Account not verified |
| 1105 | 400 | Turnstile token invalid |
| 1106 | 401 | Not logged in / session expired |
| 1107 | 403 | Not admin |
| 1205 | 429 | Too many requests |
| 1302 | 409 | User already has this status |
| 1404 | 404 | **NEW** — File not found for this user |
| 1600 | 404 | Stock not found |
| 1700 | 404 | Address not found |
| 2000 | 400 | Bad request (invalid body/params) |
| 5000 | 500 | Internal server error |

---

## 11. Changes in this release (backend)

- **NEW** `GET /admin/users/{id}/with-images` — user info + decrypted images as data URIs.
- **NEW** `GET /admin/users/{id}/files/{file_type}` — stream a decrypted ID image / business file.
- `GET /admin/users/{id}` and `GET /auth/me`: `consumer` now includes `id_image_url` and `business_file_url`.
- **FIX** `GET /admin/users` no longer crashes when `page` / `per_page` are omitted (defaults 1 / 10).
- New error code `1404` (file not found).

### Not available yet (backend gaps to plan for)
- Admin endpoints for orders, listing a provider's stocks, editing/deleting users, and updating/deleting provider types do not exist — hide these features in the UI for now.
