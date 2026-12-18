import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { invoiceApiRequest, orderItemApiRequest } from '@/apiRequest/invoice';
import {
  IssueInvoiceBodyType,
  VoidOrderItemBodyType,
} from '@/app/ValidationSchemas/invoice.schema';

const QUERY_KEY = ['invoices'];

export const useGetInvoiceByOrder = (orderId: number, enabled = true) => {
  return useQuery({
    queryKey: [...QUERY_KEY, 'order', orderId],
    queryFn: () => invoiceApiRequest.getByOrder(orderId),
    enabled: enabled && !!orderId,
    // chưa cấp phiếu là 404 -> không phải lỗi cần retry
    retry: false,
  });
};

export const useIssueInvoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: IssueInvoiceBodyType) => invoiceApiRequest.issue(body),
    onSuccess: (res) => {
      if (res.payload) {
        queryClient.setQueryData(
          [...QUERY_KEY, 'order', res.payload.orderId],
          res,
        );
      }
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
};

/** Huỷ món đổi tiền của đơn -> phải làm mới cả danh sách đơn, chi tiết đơn và phiếu */
export const useVoidOrderItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      itemId,
      body,
    }: {
      orderId: number;
      itemId: number;
      body: VoidOrderItemBodyType;
    }) => orderItemApiRequest.void(orderId, itemId, body),
    onSuccess: () => {
      for (const queryKey of [['orders'], ['order-detail'], ['invoices']]) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });
};

/**
 * Danh sách phiếu tính tiền cho trang Hoá đơn bán hàng.
 *
 * `placeholderData` giữ bảng cũ trên màn hình khi đổi trang/bộ lọc: nếu để trống, mỗi lần bấm
 * "Sau" bảng sẽ nháy về skeleton rồi mới hiện, đọc rất khó chịu khi đang dò tìm một phiếu.
 */
export const useGetInvoiceList = (query: {
  page?: number;
  limit?: number;
  fromDate?: string;
  toDate?: string;
  search?: string;
  branchId?: number;
}) =>
  useQuery({
    queryKey: ['invoices', query],
    queryFn: () => invoiceApiRequest.list(query),
    placeholderData: (previous) => previous,
  });
