import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  kitchenApiRequest,
  KitchenItemStatusType,
  SendToKitchenBodyType,
} from '@/apiRequest/kitchen';

export const KITCHEN_QUERY_KEY = ['kitchen-items'];

/**
 * Snapshot trạng thái bếp.
 *
 * `staleTime` ngắn và `placeholderData: keepPreviousData`: màn hình bếp sống bằng sự kiện, nên lần
 * lấy lại (lúc nối lại socket) không được làm cả bảng nhấp nháy trắng.
 */
export const useGetKitchenSnapshot = (branchId?: number) => {
  return useQuery({
    queryKey: [...KITCHEN_QUERY_KEY, branchId ?? 'all'],
    queryFn: () => kitchenApiRequest.snapshot(branchId),
    staleTime: 10_000,
    // Lưới an toàn cho máy bảng của bếp: socket có thể chết hẳn (hết số lần tự nối lại) mà màn hình
    // không ai bấm gì. Snapshot định kỳ giữ bảng luôn đúng dù sự kiện có tới hay không.
    refetchInterval: 15_000,
    // Máy bếp là màn hình treo tường: tab có thể không được focus mà vẫn phải cập nhật.
    refetchIntervalInBackground: true,
    placeholderData: keepPreviousData,
  });
};

export const useUpdateKitchenItemStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      itemId,
      status,
    }: {
      itemId: number;
      status: KitchenItemStatusType;
    }) => kitchenApiRequest.updateStatus(itemId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KITCHEN_QUERY_KEY });
    },
  });
};

/**
 * Gửi bếp. Không invalidate snapshot ở đây: người gửi là màn hình phục vụ, còn màn hình bếp tự nhận
 * sự kiện. Invalidate là để hộp thoại đơn biết món đã gửi (nên KHÔNG còn trong danh sách "gửi bếp").
 */
export const useSendToKitchen = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      body,
    }: {
      orderId: number;
      body?: SendToKitchenBodyType;
    }) => kitchenApiRequest.send(orderId, body ?? {}),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: KITCHEN_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      // Chi tiết đơn: gửi bếp xong thì nút phải tắt và dòng phải hiện trạng thái bếp — không
      // invalidate khoá này là màn hình vẫn tưởng 'chưa gửi' và cho bấm lại (BE trả 400 vô ích).
      queryClient.invalidateQueries({
        queryKey: ['order-detail', variables.orderId],
      });
    },
  });
};

/**
 * "Đã lên món" → đơn `COMPLETED`.
 *
 * Invalidate cả `orders` và chi tiết đơn: panel Orders đang mở phải thấy đơn hoàn tất ngay, không
 * chờ lần tải lại sau. Bảng bếp cũng vậy — thẻ rời cột "Xong" vì đơn đã đóng.
 */
export const useServeOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId: number) => kitchenApiRequest.serve(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KITCHEN_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
};
