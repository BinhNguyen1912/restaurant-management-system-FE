import http from '@/lib/http';

/**
 * Danh mục nhà cung cấp (vé #07). BE trả `{ message, data }`; ở đây bóc `payload` một lần để tầng
 * hook/màn hình dùng thẳng kiểu dữ liệu, không phải nhớ `.payload` ở mọi chỗ.
 */
export type SupplierType = {
  id: number;
  code: string;
  name: string;
  phone: string | null;
  taxCode: string | null;
  note: string | null;
  /** dương = quán còn nợ NCC; âm = đã trả trước */
  openingBalance: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  /** số phiếu nhập đã gắn — có phiếu thì không xoá được, chỉ tắt được */
  receiptCount: number;
  lastReceivedAt: string | null;
};

export type CreateSupplierBodyType = {
  /** bỏ trống thì BE tự cấp NCC001, NCC002… */
  code?: string;
  name: string;
  phone?: string;
  taxCode?: string;
  note?: string;
  openingBalance?: number;
  isActive?: boolean;
};

export type UpdateSupplierBodyType = Partial<
  Omit<CreateSupplierBodyType, 'code'>
>;

export type SupplierListQueryType = {
  search?: string;
  isActive?: boolean;
};

const prefix = '/suppliers';

const unwrap = <T>(response: { payload: T | null }): T => {
  if (response.payload === null) throw new Error('Error.EmptyPayload');
  return response.payload;
};

export const supplierApiRequest = {
  list: async (query: SupplierListQueryType = {}) => {
    const params = new URLSearchParams();
    if (query.search) params.set('search', query.search);
    if (query.isActive !== undefined)
      params.set('isActive', String(query.isActive));
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return unwrap(
      await http.get<{ message: string; data: SupplierType[] }>(
        `${prefix}${suffix}`,
      ),
    );
  },
  create: async (body: CreateSupplierBodyType) =>
    unwrap(
      await http.post<{ message: string; data: SupplierType }>(prefix, body),
    ),
  update: async (id: number, body: UpdateSupplierBodyType) =>
    unwrap(
      await http.put<{ message: string; data: SupplierType }>(
        `${prefix}/${id}`,
        body,
      ),
    ),
  remove: async (id: number) =>
    unwrap(
      await http.delete<{ message: string; data: { id: number } }>(
        `${prefix}/${id}`,
      ),
    ),
};

/** So tên theo cùng quy tắc với BE để biết người dùng gõ đúng một nhà cung cấp trong danh mục */
export const normalizeSupplierName = (name: string) =>
  name.trim().replace(/\s+/g, ' ').toLowerCase();
