import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reservationRequestApi } from '@/apiRequest/reservation';
import {
  ReservationActionType,
  ReservationStaffQueryType,
} from '@/app/ValidationSchemas/reservation.schema';

/**
 * Danh sách lượt đặt bàn của một ngày (màn hình lễ tân).
 *
 * `staleTime` ngắn + `refetchInterval`: lễ tân làm việc trên danh sách này cả ca, và người khác cũng
 * đổi trạng thái. Không để 10 phút: bấm "vào bàn" xong mà máy bên cạnh vẫn hiện "đã xác nhận" là
 * chuyện thật. Làm mới định kỳ giống `useCashShift` — màn hình chung thì phải tự cập nhật, không chờ
 * người dùng bấm gì.
 */
export const useListReservationStaff = (
  query: Partial<ReservationStaffQueryType>,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ['reservations', query],
    queryFn: () => reservationRequestApi.list(query),
    staleTime: 1000 * 20,
    refetchInterval: 30_000,
    // Bộ lọc không hợp lệ (vd giờ bắt đầu ≥ giờ kết thúc) thì KHÔNG gọi BE: gọi vẫn ra danh sách
    // rỗng, và người dùng đọc thành "hôm nay không có khách" thay vì "bộ lọc sai".
    enabled: options?.enabled ?? true,
  });
};

/**
 * Bấm một nút hành động. `invalidateQueries` cho cả họ `['reservations']` để cái danh sách tự cập
 * nhật ngay sau khi bấm — không có `router.refresh()` và không tải lại trang.
 */
export const useReservationTransitionMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: number;
      action: ReservationActionType;
    }) => reservationRequestApi.act(id, action),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['reservations'] }),
  });
};
