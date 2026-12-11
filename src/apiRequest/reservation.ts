import http from '@/lib/http';
import {
  GetListReservationStaffResType,
  ReservationActionType,
  ReservationStaffQueryType,
  ReservationTransitionResType,
} from '@/app/ValidationSchemas/reservation.schema';

const prefix = '/reservation';

/**
 * Đường của từng hành động nghiệp vụ (#01). Cố ý không có `PATCH /reservation/:id {status}`:
 * "khách không tới" và "hoàn tất" cùng là một lần UPDATE nhưng là hai chuyện khác nhau, và tiền cọc
 * bám theo đúng chuyện đã xảy ra.
 */
const actionRoute: Record<ReservationActionType, string> = {
  CONFIRM: 'confirm',
  CHECK_IN: 'check-in',
  NO_SHOW: 'no-show',
  COMPLETE: 'complete',
  CANCEL: 'cancel',
};

export const reservationRequestApi = {
  list: (query?: Partial<ReservationStaffQueryType>) => {
    let qs = '';
    if (query && Object.keys(query).length) {
      const params = new URLSearchParams();
      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null)
          params.append(key, String(value));
      });
      const s = params.toString();
      qs = s ? `?${s}` : '';
    }
    return http.get<GetListReservationStaffResType>(
      `${prefix}/listReservation${qs}`,
    );
  },
  act: (id: number, action: ReservationActionType) =>
    http.post<ReservationTransitionResType>(
      `${prefix}/${id}/${actionRoute[action]}`,
      {},
    ),
};
