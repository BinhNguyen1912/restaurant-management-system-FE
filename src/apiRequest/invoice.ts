import http from '@/lib/http';
import {
  InvoiceType,
  IssueInvoiceBodyType,
  VoidOrderItemBodyType,
} from '@/app/ValidationSchemas/invoice.schema';

/** Một dòng trong danh sách phiếu: không kèm `itemsSnapshot`/`taxLines` để nhẹ */
export type InvoiceListItemType = {
  id: number;
  branchId: number;
  orderId: number;
  code: string;
  customerName: string;
  customerPhone: string | null;
  subtotal: number;
  discountTotal: number;
  serviceChargeAmount: number;
  taxTotal: number;
  tipAmount: number;
  grandTotal: number;
  currency: string;
  note: string | null;
  issuedAt: string;
  issuedById: number | null;
};

export type InvoiceListPageType = {
  data: InvoiceListItemType[];
  totalItems: number;
  totalPages: number;
  page: number;
  limit: number;
  totals: { grandTotal: number; taxTotal: number };
};

/**
 * Phiếu tính tiền + huỷ món.
 *
 * `POST /invoices` là **idempotent theo đơn**: gọi lại trả đúng phiếu đã cấp (in lại), không cấp
 * số mới. Nhờ vậy FE không cần phân biệt "xuất lần đầu" và "in lại".
 */
export const invoiceApiRequest = {
  issue: (body: IssueInvoiceBodyType) =>
    http.post<InvoiceType>('invoices', body),
  getByOrder: (orderId: number) =>
    http.get<InvoiceType>(`invoices/order/${orderId}`),
  /**
   * Danh sách phiếu tính tiền — tra theo số phiếu, tên khách, SĐT hoặc mã đơn.
   *
   * Dùng cho trang "Hoá đơn bán hàng": trước đây muốn xem lại một phiếu phải nhớ `orderId` rồi
   * đi qua màn hình đơn hàng, nên thực tế không ai tra được phiếu nào.
   */
  list: (
    query: {
      page?: number;
      limit?: number;
      fromDate?: string;
      toDate?: string;
      search?: string;
      branchId?: number;
    } = {},
  ) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') params.set(key, String(value));
    });
    const qs = params.toString();
    return http.get<InvoiceListPageType>(`invoices${qs ? `?${qs}` : ''}`);
  },
};

/** Huỷ MỘT món trong đơn đang mở (khác huỷ cả đơn: `PUT /orders/:id`) */
export const orderItemApiRequest = {
  void: (orderId: number, itemId: number, body: VoidOrderItemBodyType) =>
    http.post<{ order: unknown }>(
      `orders/${orderId}/items/${itemId}/void`,
      body,
    ),
};
