import http from '@/lib/http';

/**
 * Đơn mua hàng (vé #08, F2 đợt 2).
 *
 * BE trả `{ message, data }`; ở đây bóc `payload` một lần để tầng hook/màn hình dùng thẳng kiểu dữ
 * liệu, không phải nhớ `.payload` ở mọi chỗ.
 */
export type PurchaseOrderStatusType =
  | 'DRAFT'
  | 'ORDERED'
  | 'PARTIALLY_RECEIVED'
  | 'RECEIVED'
  | 'CLOSED'
  | 'CANCELLED';

export type PurchaseOrderLineType = {
  id: number;
  ingredientId: number;
  ingredientName: string;
  unitId: string;
  orderedQty: number;
  receivedQty: number;
  /** còn phải giao = orderedQty − receivedQty */
  remainingQty: number;
  unitCost: number;
  note: string | null;
  /** số phiếu nhập đã sinh cho dòng này */
  receiptCount: number;
};

export type PurchaseOrderReceiptType = {
  id: number;
  lineId: number | null;
  ingredientId: number;
  ingredientName: string;
  quantity: number;
  unitCost: number;
  stockAfter: number;
  note: string | null;
  receivedAt: string;
  createdByName: string | null;
};

export type PurchaseOrderType = {
  id: number;
  code: string;
  supplierId: number;
  supplierCode: string;
  supplierName: string;
  status: PurchaseOrderStatusType;
  expectedAt: string | null;
  note: string | null;
  /** giá trị ĐẶT */
  totalAmount: number;
  /** giá trị ĐÃ NHẬN = Σ phiếu nhập thật */
  receivedAmount: number;
  closedReason: string | null;
  createdAt: string;
  updatedAt: string;
  createdByName: string | null;
  lines: PurchaseOrderLineType[];
  /** chỉ có ở chi tiết */
  receipts?: PurchaseOrderReceiptType[];
};

export type PurchaseOrderLineInputType = {
  ingredientId: number;
  orderedQty: number;
  unitCost?: number;
  note?: string;
};

export type CreatePurchaseOrderBodyType = {
  supplierId: number;
  expectedAt?: string;
  note?: string;
  status?: 'DRAFT' | 'ORDERED';
  lines: PurchaseOrderLineInputType[];
};

export type UpdatePurchaseOrderBodyType = {
  supplierId?: number;
  expectedAt?: string | null;
  note?: string | null;
  lines?: PurchaseOrderLineInputType[];
};

export type ReceivePurchaseOrderBodyType = {
  note?: string;
  images?: string[];
  lines: { lineId: number; quantity: number; unitCost?: number }[];
};

export type PurchaseOrderListQueryType = {
  status?: PurchaseOrderStatusType;
  supplierId?: number;
  search?: string;
  page?: number;
  limit?: number;
};

export type IngredientOptionType = {
  id: number;
  name: string;
  unitId: string;
  stock: number;
};

const prefix = '/purchase-orders';

const unwrap = <T>(response: { payload: T | null }): T => {
  if (response.payload === null) throw new Error('Error.EmptyPayload');
  return response.payload;
};

/** bóc thẳng  của phản hồi một-thực-thể (chi tiết, tạo, sửa, nhận, huỷ, đóng) */
const unwrapData = <T>(response: {
  payload: { message: string; data: T } | null;
}): T => {
  if (response.payload === null) throw new Error('Error.EmptyPayload');
  return response.payload.data;
};

export const purchaseOrderApiRequest = {
  list: async (query: PurchaseOrderListQueryType = {}) => {
    const params = new URLSearchParams();
    if (query.status) params.set('status', query.status);
    if (query.supplierId) params.set('supplierId', String(query.supplierId));
    if (query.search) params.set('search', query.search);
    if (query.page) params.set('page', String(query.page));
    if (query.limit) params.set('limit', String(query.limit));
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return unwrap(
      await http.get<{
        message: string;
        data: PurchaseOrderType[];
        total: number;
        page: number;
        limit: number;
      }>(`${prefix}${suffix}`),
    );
  },
  detail: async (id: number) =>
    unwrapData(
      await http.get<{ message: string; data: PurchaseOrderType }>(
        `${prefix}/${id}`,
      ),
    ),
  create: async (body: CreatePurchaseOrderBodyType) =>
    unwrapData(
      await http.post<{ message: string; data: PurchaseOrderType }>(
        prefix,
        body,
      ),
    ),
  update: async (id: number, body: UpdatePurchaseOrderBodyType) =>
    unwrapData(
      await http.put<{ message: string; data: PurchaseOrderType }>(
        `${prefix}/${id}`,
        body,
      ),
    ),
  confirm: async (id: number) =>
    unwrapData(
      await http.post<{ message: string; data: PurchaseOrderType }>(
        `${prefix}/${id}/confirm`,
        {},
      ),
    ),
  receive: async (id: number, body: ReceivePurchaseOrderBodyType) =>
    unwrapData(
      await http.post<{ message: string; data: PurchaseOrderType }>(
        `${prefix}/${id}/receipts`,
        body,
      ),
    ),
  cancel: async (id: number, reason?: string) =>
    unwrapData(
      await http.post<{ message: string; data: PurchaseOrderType }>(
        `${prefix}/${id}/cancel`,
        { reason },
      ),
    ),
  close: async (id: number, reason: string) =>
    unwrapData(
      await http.post<{ message: string; data: PurchaseOrderType }>(
        `${prefix}/${id}/close`,
        { reason },
      ),
    ),
  /**
   * Nguyên liệu cho ô chọn dòng hàng. `limit=500`: mặc định BE là 10, và một danh mục 31 nguyên liệu
   * mà ô chọn chỉ có 10 dòng thì người dùng tưởng quán thiếu nguyên liệu (đúng lỗi đã gặp ở vé #06).
   */
  ingredientOptions: async () =>
    unwrap(
      await http.get<{ data: IngredientOptionType[] }>(
        '/ingredients?limit=500',
      ),
    ),
};

/** Nhãn trạng thái — dùng chung cho bảng, bộ lọc và huy hiệu */
export const PURCHASE_ORDER_STATUSES: PurchaseOrderStatusType[] = [
  'DRAFT',
  'ORDERED',
  'PARTIALLY_RECEIVED',
  'RECEIVED',
  'CLOSED',
  'CANCELLED',
];
