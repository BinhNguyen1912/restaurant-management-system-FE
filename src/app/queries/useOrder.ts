import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import orderApiRequest from '@/apiRequest/order';
import {
  OrderQueryType,
  GuestCreateNewOrderType,
  OrdersListResType,
  UpdateOrderType,
  TransferOrderTableBodyType,
  MergeOrdersBodyType,
} from '@/app/ValidationSchemas/order.schema';

export const useGetOrderListQuery = (
  params?: OrderQueryType,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ['orders', params],
    queryFn: () => orderApiRequest.getOrdersList(params),
    enabled: options?.enabled ?? true,
  });
};

export const useGetOrderDetailQuery = (id: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['order-detail', id],
    queryFn: () => orderApiRequest.getOrderDetail(id),
    enabled: enabled && !!id,
  });
};

export const useUpdateOrderMutation = () => {
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateOrderType }) =>
      orderApiRequest.updateOrder(id, data),
  });
};

/**
 * Chuyển đơn sang bàn khác. Đổi bàn động vào cả ba chỗ hiển thị: danh sách đơn, chi tiết đơn (bàn
 * hiện tại) và sơ đồ bàn (bàn cũ/mới đổi trạng thái) — nên làm mới cả ba, không chỉ đơn.
 */
export const useTransferOrderTableMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: number;
      body: TransferOrderTableBodyType;
    }) => orderApiRequest.transferTable(id, body),
    onSuccess: () => {
      for (const queryKey of [
        ['orders'],
        ['order-detail'],
        ['tableNodes'],
        ['invoices'],
      ]) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });
};

/**
 * Gộp đơn. Đơn bị gộp biến mất khỏi danh sách đơn đang mở, đơn nhận đổi tiền, và sơ đồ bàn có
 * thể đổi (bàn của đơn bị gộp trả về trống) — làm mới cả bốn nguồn như chuyển bàn.
 */
export const useMergeOrdersMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: MergeOrdersBodyType }) =>
      orderApiRequest.mergeOrders(id, body),
    onSuccess: () => {
      for (const queryKey of [
        ['orders'],
        ['order-detail'],
        ['tableNodes'],
        ['invoices'],
      ]) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });
};

export const useCreateGuestOrderMutation = () => {
  return useMutation({
    mutationFn: ({
      data,
      voucherCode,
    }: {
      data: GuestCreateNewOrderType;
      voucherCode?: string;
    }) => orderApiRequest.createGuestOrder(data, voucherCode),
  });
};

/**
 * Tạo đơn cho khách.
 *
 * `onSuccess` bắt buộc phải có: trang Đơn hàng mở dialog một bàn và đọc danh sách đơn theo
 * `tableNodeId`. Thiếu bước làm mới thì tạo đơn xong dialog vẫn hiện "không có đơn hàng nào" —
 * người dùng bấm tạo lần hai và sinh đơn trùng. Làm mới cùng bộ nguồn như chuyển bàn/gộp đơn, và
 * thêm `tableNodes` vì bàn vừa có khách nên trạng thái sơ đồ đổi.
 */
export const useCreateOrderForGuestMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      guestId,
      orders,
      voucherCode,
    }: {
      guestId: number;
      orders: GuestCreateNewOrderType;
      voucherCode?: string;
    }) => orderApiRequest.createOrderForGuest(guestId, orders, voucherCode),
    onSuccess: () => {
      for (const queryKey of [
        ['orders'],
        ['order-detail'],
        ['tableNodes'],
        ['invoices'],
      ]) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });
};

/**
 * Thu tiền (tiền mặt). Sau khi thu, mọi màn hình tiền phải được làm mới: nếu chỉ refetch danh sách
 * đơn thì sổ quỹ / sổ cái / báo cáo / dashboard vẫn hiện số cũ tới hết `staleTime`.
 */
export const usePayOrdersByGuestMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ guestId, note }: { guestId: number; note?: string }) =>
      orderApiRequest.payOrdersByGuest(guestId, { method: 'CASH', note }),
    onSuccess: () => {
      for (const queryKey of [
        ['orders'],
        ['order-detail'],
        ['cash-shifts'],
        ['cash-book'],
        ['cash-book-lines'],
        ['ledger-entries'],
        ['ledger-integrity'],
        ['revenue-report'],
      ]) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });
};
