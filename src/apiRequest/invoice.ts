import http from '@/lib/http';
import {
  InvoiceType,
  IssueInvoiceBodyType,
  VoidOrderItemBodyType,
} from '@/app/ValidationSchemas/invoice.schema';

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
};

/** Huỷ MỘT món trong đơn đang mở (khác huỷ cả đơn: `PUT /orders/:id`) */
export const orderItemApiRequest = {
  void: (orderId: number, itemId: number, body: VoidOrderItemBodyType) =>
    http.post<{ order: unknown }>(
      `orders/${orderId}/items/${itemId}/void`,
      body,
    ),
};
