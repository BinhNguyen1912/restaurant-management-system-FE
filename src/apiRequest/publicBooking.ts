import http from '@/lib/http';

/**
 * API đặt bàn CÔNG KHAI — dùng cho trang `/booking`, khách không có tài khoản.
 *
 * Tách khỏi `reservation.ts` (danh sách + 5 hành động của lễ tân, tất cả đều cần Bearer): hai nhóm
 * này khác nhau về quyền truy cập, nên để chung một tệp thì một lần sửa `http` hay thêm header là
 * dễ ảnh hưởng nhầm cả hai. Ở đây mọi thứ đều `@IsPublic` phía BE.
 *
 * Lưu ý về 401: `http` của repo này không ném lỗi khi 401 mà đá thẳng về `/auth/login`
 * (`src/lib/http.ts`). Vì vậy ba route dưới đây phải là route công khai thật — nếu ai đổi `@IsPublic`
 * ở BE thì khách sẽ bị ném sang trang đăng nhập giữa lúc đặt bàn, im lặng.
 */
export type PublicBranch = {
  id: number;
  name: string;
  address: string;
  phone: string | null;
};

export type PublicAvailabilitySlot = {
  /** ISO datetime của khung giờ bắt đầu */
  start: string;
  /** số bàn còn trống ở khung đó */
  remaining: number;
};

export type PublicReservationBody = {
  branchId: number;
  customerName: string;
  customerPhone: string;
  guestCount: number;
  reservationTime: string;
  note?: string;
  marketingConsent?: boolean;
};

export type PublicReservationResult = {
  id: number;
  customerName: string;
  customerPhone: string;
  guestCount: number;
  reservationTime: string;
  status: string;
  note: string | null;
  branchId: number;
};

export const publicBookingApiRequest = {
  /** Chi nhánh đang mở — chỉ tên/địa chỉ/điện thoại, không có dữ liệu vận hành. */
  branches: () => http.get<{ data: PublicBranch[] }>('/public/branches'),

  /**
   * Khung giờ còn bàn trong một ngày.
   *
   * `cache: 'no-store'`: số bàn trống đổi theo từng lượt đặt, nên dữ liệu cache lại là lời nói dối
   * ngay sau lượt đặt kế tiếp. Next 14 mặc định `force-cache` cho `fetch`, nên phải nói rõ.
   */
  availability: (query: {
    branchId: number;
    date: string;
    guestCount: number;
  }) => {
    const params = new URLSearchParams({
      branchId: String(query.branchId),
      date: query.date,
      guestCount: String(query.guestCount),
    });
    return http.get<{
      data: PublicAvailabilitySlot[];
      branchId: number;
      date: string;
      guestCount: number;
    }>(`/public/reservation/availability?${params.toString()}`, {
      cache: 'no-store',
    });
  },

  /** Tạo lượt đặt. 409 = hết bàn ở khung giờ đó (dữ liệu gửi hợp lệ, quán kín giờ). */
  create: (body: PublicReservationBody) =>
    http.post<PublicReservationResult>('/public/reservation', body),
};
