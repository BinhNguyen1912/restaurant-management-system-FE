import http from '@/lib/http';
import {
  CreateOrderSplitBody,
  OrderSplitType,
  SplitPartReceiptType,
} from '@/app/ValidationSchemas/order-split.schema';

const prefix = '/order-splits';

/**
 * Tách hoá đơn (ticket #05). Tách KHÔNG đổi tiền của hoá đơn: BE chia số đã có thành các phần và
 * bảo đảm Σ các phần = hoá đơn gốc tới từng đồng, nên FE chỉ hiển thị số BE trả về.
 */
export const orderSplitApiRequest = {
  create: (body: CreateOrderSplitBody) =>
    http.post<OrderSplitType>(prefix, body),
  get: (id: number) => http.get<OrderSplitType>(`${prefix}/${id}`),
  /** hoá đơn của khách đã tách chưa — `split: null` = chưa tách (không phải lỗi) */
  getOpenByGuest: (guestId: number) =>
    http.get<{ split: OrderSplitType | null }>(`${prefix}/guest/${guestId}`),
  payPart: (id: number, partIndex: number, note?: string) =>
    http.post<OrderSplitType>(`${prefix}/${id}/parts/${partIndex}/pay`, {
      note,
    }),
  receipt: (id: number, partIndex: number) =>
    http.get<SplitPartReceiptType>(
      `${prefix}/${id}/parts/${partIndex}/receipt`,
    ),
};
