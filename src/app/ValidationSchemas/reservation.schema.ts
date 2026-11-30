/**
 * Kiểu dữ liệu cho màn hình lễ tân (plan §F1 lát cắt 4 / ticket #04).
 *
 * `allowedActions` do BE trả về từ ma trận trạng thái của #01 — FE **không** chép lại ma trận đó.
 * Chép là lệch: thêm một hành động ở BE thì màn hình vẫn hiện nút cũ, hoặc tệ hơn là gửi một hành
 * động mà ma trận đã từ chối.
 */
export type ReservationStatusType =
  | 'PENDING'
  | 'DEPOSITED'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

/** Hành động nghiệp vụ, mỗi hành động một route ở BE — không có `PATCH status` tự do */
export type ReservationActionType =
  | 'CONFIRM'
  | 'CHECK_IN'
  | 'NO_SHOW'
  | 'COMPLETE'
  | 'CANCEL';

export type ReservationStaffQueryType = {
  page?: number;
  limit?: number;
  /** ngày dạng YYYY-MM-DD (BE hiểu là nửa đêm **UTC**, nên màn hình gửi fromDate/toDate thay thế) */
  date?: string;
  fromDate?: string;
  toDate?: string;
  status?: ReservationStatusType;
  search?: string;
  branchId?: number;
};

export type ReservationStaffRowType = {
  id: number;
  customerName: string;
  customerPhone: string;
  guestCount: number;
  reservationTime: string;
  status: ReservationStatusType;
  note: string | null;
  depositAmount: number | null;
  depositKind?: 'SECURITY' | 'PREPAYMENT';
  tableNode?: {
    id?: number;
    name: string;
    seats?: number;
    area?: { id: number; name: string } | null;
  } | null;
  allowedActions: ReservationActionType[];
};

export type GetListReservationStaffResType = {
  data: ReservationStaffRowType[];
  total: number;
  page: number;
  limit: number;
  message?: string;
};

export type ReservationTransitionResType = {
  message: string;
  data: ReservationStaffRowType;
};
