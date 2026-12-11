// import {
//   CreateOrdersBodyType,
//   CreateOrdersResType,
//   GetOrderDetailResType,
//   GetOrdersQueryParamsType,
//   GetOrdersResType,
//   PayGuestOrdersBodyType,
//   PayGuestOrdersResType,
//   UpdateOrderBodyType,
//   UpdateOrderResType,
// } from '@/app/SchemaModel/order.schema';
import {
  GuestCreateNewOrderType,
  OrderType,
  OrderQueryType,
  OrderDetailType,
  OrdersListResType,
  OrderResType,
  UpdateOrderType,
  UpdateOrderResType,
  TransferOrderTableBodyType,
  MergeOrdersBodyType,
  TransferOrderTableResType,
  MergeOrdersResType,
} from '@/app/ValidationSchemas/order.schema';
import http from '@/lib/http';
const prefix = '/orders';
const orderApiRequest = {
  createGuestOrder: (body: GuestCreateNewOrderType, voucherCode?: string) =>
    http.post<OrderResType>(
      `guest/new-order${voucherCode ? `?voucherCode=${encodeURIComponent(voucherCode)}` : ''}`,
      body,
    ),
  createOrderForGuest: (
    guestId: number,
    body: GuestCreateNewOrderType,
    voucherCode?: string,
  ) =>
    http.post<OrderResType>(
      `orders/create-order-for-guest/${guestId}${voucherCode ? `?voucherCode=${encodeURIComponent(voucherCode)}` : ''}`,
      body,
    ),
  updateOrder: (id: number, body: UpdateOrderType) =>
    http.put<UpdateOrderResType>(`orders/${id}`, body),
  /**
   * Chuyển đơn sang bàn khác (khách đổi bàn). Chỉ đổi chỗ ngồi — tiền của đơn không đổi, nên
   * không có trường tiền nào trong body.
   */
  transferTable: (id: number, body: TransferOrderTableBodyType) =>
    http.post<TransferOrderTableResType>(`orders/${id}/transfer-table`, body),
  /**
   * Gộp đơn: đơn `id` bị huỷ, món dồn sang `body.targetOrderId`. Tiền đơn nhận do BE tính lại.
   */
  mergeOrders: (id: number, body: MergeOrdersBodyType) =>
    http.post<MergeOrdersResType>(`orders/${id}/merge-into`, body),
  getOrdersList: (params?: OrderQueryType) => {
    if (!params) return http.get<OrdersListResType>('orders');

    console.log('Order API params:', params);
    console.log('fromDate:', params.fromDate);
    console.log('toDate:', params.toDate);

    // Gửi theo schema backend - 4 trường bắt buộc: page, limit, fromDate, toDate
    const body: any = {
      page: params.page || 1,
      limit: params.limit || 10,
      search: params.search,
      status: params.status,
      type: params.type,
      tableNodeId: params.tableNodeId,
    };

    // Xử lý fromDate và toDate
    if (params.fromDate) {
      body.fromDate =
        params.fromDate instanceof Date
          ? params.fromDate.toISOString()
          : params.fromDate;
    }
    if (params.toDate) {
      body.toDate =
        params.toDate instanceof Date
          ? params.toDate.toISOString()
          : params.toDate;
    }
    if (params.createdAt) {
      body.createdAt =
        params.createdAt instanceof Date
          ? params.createdAt.toISOString()
          : params.createdAt;
    }
    if (params.updatedAt) {
      body.updatedAt =
        params.updatedAt instanceof Date
          ? params.updatedAt.toISOString()
          : params.updatedAt;
    }

    console.log('Order API body:', body);
    console.log('fromDate string:', body.fromDate);
    console.log('toDate string:', body.toDate);

    return http.post<OrdersListResType>('/orders/lists', body);
  },
  getOrderDetail: (id: number) =>
    http.get<OrdersListResType['data']>(`${prefix}/${id}`),

  /**
   * Thu tiền các đơn đang mở của khách — POST (trước đây GET, endpoint ghi tiền mà khai báo GET
   * thì bị prefetch/retry gọi hộ, và không có body để ghi phương thức thu).
   */
  payOrdersByGuest: (
    guestId: number,
    body: { method?: 'CASH'; note?: string } = {},
  ) =>
    http.post<{ payload: OrderDetailType[] }>(
      `${prefix}/pay-guest/${guestId}`,
      {
        method: body.method ?? 'CASH',
        note: body.note,
      },
    ),
};

export default orderApiRequest;
