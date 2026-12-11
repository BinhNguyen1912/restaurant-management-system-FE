import { useMutation, useQuery } from '@tanstack/react-query';
import {
  publicBookingApiRequest,
  type PublicReservationBody,
} from '@/apiRequest/publicBooking';

/**
 * Chi nhánh cho form đặt bàn công khai.
 *
 * `staleTime` dài: danh sách chi nhánh gần như không đổi trong một phiên, và mỗi lần gọi là một
 * request tới BE chỉ để lấy 4 trường.
 */
export const usePublicBranches = () =>
  useQuery({
    queryKey: ['public', 'branches'],
    queryFn: () => publicBookingApiRequest.branches(),
    staleTime: 1000 * 60 * 30,
  });

/**
 * Khung giờ còn bàn.
 *
 * `enabled` chỉ bật khi đã đủ dữ kiện: chi nhánh + ngày + số khách. Gọi thiếu tham số thì BE trả 400
 * và người dùng đọc thành "trang lỗi" thay vì "chưa chọn ngày".
 */
export const usePublicAvailability = (query: {
  branchId: number | null;
  date: string;
  guestCount: number;
}) =>
  useQuery({
    queryKey: ['public', 'availability', query],
    queryFn: () =>
      publicBookingApiRequest.availability({
        branchId: query.branchId as number,
        date: query.date,
        guestCount: query.guestCount,
      }),
    // Số bàn trống thay đổi theo từng lượt đặt của người khác: đừng giữ lâu.
    staleTime: 1000 * 20,
    enabled:
      Boolean(query.branchId) && Boolean(query.date) && query.guestCount > 0,
  });

export const useCreatePublicReservation = () =>
  useMutation({
    mutationFn: (body: PublicReservationBody) =>
      publicBookingApiRequest.create(body),
  });
