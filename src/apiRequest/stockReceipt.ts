import http from '@/lib/http';

export type StockReceiptType = {
  id: number;
  ingredientId: number;
  quantity: number;
  unitCost: number;
  /** đọc ưu tiên danh mục: nhà cung cấp đổi tên thì phiếu cũ hiện tên mới */
  supplier: string | null;
  supplierId?: number | null;
  supplierCode?: string | null;
  note: string | null;
  images: string[];
  stockAfter: number;
  receivedAt: string;
  createdById: number | null;
  createdByName?: string | null;
};

export type CreateStockReceiptBodyType = {
  quantity: number;
  unitCost?: number;
  /** nhà cung cấp trong danh mục (vé #07) — có thì thắng cột chuỗi */
  supplierId?: number;
  supplier?: string;
  note?: string;
  images?: string[];
};

const prefix = '/ingredients';

export const stockReceiptApiRequest = {
  /** Nhập hàng: BE cộng dồn tồn kho, trả tồn mới + giá vốn mới */
  create: (ingredientId: number, body: CreateStockReceiptBodyType) =>
    http.post<{
      data: { receipt: StockReceiptType; stock: number; unitCost: number };
    }>(`${prefix}/${ingredientId}/receipts`, body),
  list: (ingredientId: number) =>
    http.get<{ message: string; data: StockReceiptType[] }>(
      `${prefix}/${ingredientId}/receipts`,
    ),
};
