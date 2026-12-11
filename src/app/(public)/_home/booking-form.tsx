'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  usePublicBranches,
  usePublicAvailability,
  useCreatePublicReservation,
} from '@/app/queries/usePublicBooking';
import { HttpError, EntityError } from '@/lib/http';
import type { PublicReservationResult } from '@/apiRequest/publicBooking';

/**
 * Đặt bàn công khai — khách không cần tài khoản.
 *
 * Ba quyết định trong luồng này đều xuất phát từ việc khách chưa đăng nhập:
 *
 *  1. **Không chọn bàn.** Api công khai không trả sơ đồ bàn (toạ độ, token, sức chứa), và khách
 *     không biết mặt bằng quán. Server tự xếp bàn theo số khách + khung giờ, rồi trả về giờ đã đặt.
 *  2. **Số điện thoại là bắt buộc.** Đó là kênh liên hệ duy nhất khi khách không có tài khoản, và
 *     cũng là khoá gộp hồ sơ khách để lần sau quán nhận ra khách quen.
 *  3. **Giờ chọn từ khung giờ của quán** (`/public/reservation/availability`), không phải ô nhập
 *     tự do: khung phục vụ là 120 phút cố định, khách chọn 19:15 thì bếp không xếp được.
 */
type Step = 'form' | 'done';

const MIN_GUESTS = 1;
const MAX_GUESTS = 50;

/** `YYYY-MM-DD` theo giờ địa phương, không dùng `toISOString` (nó đổi sang UTC và lệch ngày). */
function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Ngày mặc định cho ô chọn.
 *
 * Không phải "hôm nay" một cách máy móc: quán đóng lúc 23:00 và khung cuối bắt đầu 21:00, nên sau
 * 21:00 hôm nay KHÔNG còn khung nào — mở trang ra là thấy "ngày này không còn khung giờ phù hợp".
 * Khách đọc câu đó sẽ tưởng quán kín cả tuần. Mặc định sang ngày mai thì lần mở trang nào cũng có
 * giờ để chọn.
 */
function defaultBookingDate(now = new Date()) {
  const LAST_SLOT_HOUR = 21;
  if (now.getHours() >= LAST_SLOT_HOUR) {
    return localDateString(
      new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
    );
  }
  return localDateString(now);
}

function formatSlotTime(iso: string) {
  const date = new Date(iso);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function formatSlotDay(iso: string) {
  const date = new Date(iso);
  return date.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
  });
}

export default function BookingForm() {
  const [step, setStep] = useState<Step>('form');
  const [branchId, setBranchId] = useState<number | null>(null);
  const [date, setDate] = useState(() => defaultBookingDate());
  const [guestCount, setGuestCount] = useState(2);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [note, setNote] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [reservation, setReservation] =
    useState<PublicReservationResult | null>(null);

  const branches = usePublicBranches();
  /*
   * `useMemo` chứ không `?? []` trực tiếp: mảng rỗng mới ở mỗi lần render làm `useEffect`/`useMemo`
   * bên dưới thấy dependency "đổi" liên tục, nên chúng chạy lại mọi render và (ở effect chọn chi
   * nhánh) gọi `setBranchId` trong vòng lặp.
   */
  const branchList = useMemo(
    () => branches.data?.payload?.data ?? [],
    [branches.data],
  );

  // Chọn chi nhánh đầu tiên một lần, để khách không phải bấm nếu quán chỉ có một cơ sở.
  useEffect(() => {
    if (branchId === null && branchList.length > 0)
      setBranchId(branchList[0].id);
  }, [branchId, branchList]);

  const availability = usePublicAvailability({ branchId, date, guestCount });
  const slots = useMemo(
    () => availability.data?.payload?.data ?? [],
    [availability.data],
  );

  // Đổi ngày/chi nhánh/số khách thì khung giờ cũ không còn ý nghĩa — giữ lại là đặt nhầm giờ của
  // một ngày khác.
  useEffect(() => {
    setSelectedSlot(null);
  }, [branchId, date, guestCount]);

  const create = useCreatePublicReservation();

  const selectedBranch = useMemo(
    () => branchList.find((branch) => branch.id === branchId) ?? null,
    [branchId, branchList],
  );

  const trimmedName = customerName.trim();
  const trimmedPhone = customerPhone.trim();
  const canSubmit =
    Boolean(branchId) &&
    Boolean(selectedSlot) &&
    trimmedName.length > 0 &&
    trimmedPhone.length > 0 &&
    guestCount >= MIN_GUESTS &&
    !create.isPending;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});
    if (!canSubmit || !selectedSlot || !branchId) return;

    try {
      const result = await create.mutateAsync({
        branchId,
        customerName: trimmedName,
        customerPhone: trimmedPhone,
        guestCount,
        reservationTime: selectedSlot,
        ...(note.trim() ? { note: note.trim() } : {}),
        // Chỉ gửi khi khách đã trả lời; `undefined` = chưa hỏi, BE không ghi gì (NĐ 13/2023).
        ...(marketingConsent ? { marketingConsent: true } : {}),
      });
      setReservation(result.payload);
      setStep('done');
    } catch (error) {
      if (error instanceof EntityError) {
        // Lỗi theo từng ô: gắn vào đúng ô để khách sửa, thay vì một câu chung chung.
        const next: Record<string, string> = {};
        for (const issue of error.payload.errors)
          next[issue.path] = issue.message;
        setFieldErrors(next);
        return;
      }
      if (error instanceof HttpError && error.status === 409) {
        // Hết bàn ở khung giờ đã chọn — dữ liệu hợp lệ, chỉ là quán kín. Mời chọn giờ khác.
        setFormError('Khung giờ này vừa kín bàn. Vui lòng chọn giờ khác.');
        setSelectedSlot(null);
        void availability.refetch();
        return;
      }
      setFormError(
        error instanceof HttpError
          ? (error.payload?.message ?? error.message)
          : 'Không gửi được yêu cầu. Vui lòng thử lại.',
      );
    }
  };

  if (step === 'done' && reservation) {
    return (
      <section className="prose booking-page">
        <small>QRDER / ĐẶT BÀN</small>
        <h1>
          Hẹn gặp bạn <em>bên bàn ăn.</em>
        </h1>
        <p className="lede">
          Yêu cầu đã được ghi nhận. Quán sẽ gọi xác nhận theo số điện thoại bạn
          để lại.
        </p>
        <hr />
        <div className="booking-summary">
          <dl>
            <dt>Mã lượt đặt</dt>
            <dd>#{reservation.id}</dd>
            <dt>Chi nhánh</dt>
            <dd>{selectedBranch?.name ?? `#${reservation.branchId}`}</dd>
            <dt>Thời gian</dt>
            <dd>
              {formatSlotDay(reservation.reservationTime)} ·{' '}
              {formatSlotTime(reservation.reservationTime)}
            </dd>
            <dt>Số khách</dt>
            <dd>{reservation.guestCount} người</dd>
            <dt>Người đặt</dt>
            <dd>
              {reservation.customerName} · {reservation.customerPhone}
            </dd>
            {reservation.note ? (
              <>
                <dt>Ghi chú</dt>
                <dd>{reservation.note}</dd>
              </>
            ) : null}
          </dl>
          <p className="booking-note-inline">
            Bàn cụ thể do quán xếp theo số khách và khung giờ, bạn không cần
            chọn trước.
          </p>
          <button
            type="button"
            className="cta dark"
            onClick={() => {
              setStep('form');
              setReservation(null);
              setSelectedSlot(null);
            }}
          >
            Đặt lượt khác
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="prose booking-page">
      <small>QRDER / ĐẶT BÀN</small>
      <h1>
        Hẹn gặp bạn <em>bên bàn ăn.</em>
      </h1>
      <p className="lede">
        Chọn chi nhánh và khung giờ còn bàn. Quán sẽ gọi xác nhận trước giờ hẹn.
      </p>
      <hr />

      <form className="booking-form" onSubmit={submit} noValidate>
        <div className="booking-field">
          <label htmlFor="branch">Chi nhánh</label>
          <select
            id="branch"
            value={branchId ?? ''}
            onChange={(event) => setBranchId(Number(event.target.value))}
            disabled={branches.isLoading || branchList.length === 0}
            required
          >
            {branchList.length === 0 ? (
              <option value="">Đang tải chi nhánh…</option>
            ) : null}
            {branchList.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name} — {branch.address}
              </option>
            ))}
          </select>
          {branches.isError ? (
            <p className="booking-error" role="alert">
              Không tải được danh sách chi nhánh. Vui lòng tải lại trang.
            </p>
          ) : null}
        </div>

        <div className="booking-row">
          <div className="booking-field">
            <label htmlFor="date">Ngày</label>
            <input
              id="date"
              type="date"
              value={date}
              min={localDateString(new Date())}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </div>
          <div className="booking-field">
            <label htmlFor="guests">Số khách</label>
            <input
              id="guests"
              type="number"
              min={MIN_GUESTS}
              max={MAX_GUESTS}
              value={guestCount}
              onChange={(event) =>
                setGuestCount(
                  Math.min(
                    MAX_GUESTS,
                    Math.max(
                      MIN_GUESTS,
                      Number(event.target.value) || MIN_GUESTS,
                    ),
                  ),
                )
              }
              required
            />
            {fieldErrors.guestCount ? (
              <p className="booking-error" role="alert">
                {fieldErrors.guestCount}
              </p>
            ) : null}
          </div>
        </div>

        <fieldset className="booking-field">
          <legend>Khung giờ</legend>
          {availability.isLoading ? (
            <p className="booking-hint">Đang tìm bàn trống…</p>
          ) : availability.isError ? (
            /*
             * Phân biệt "hết bàn" với "không gọi được API". Gộp hai thứ này thành một câu thì khách
             * đọc "ngày này hết bàn" trong khi thật ra mạng hỏng — và sẽ đi chọn ngày khác vô ích.
             */
            <p className="booking-error" role="alert">
              Không tải được khung giờ. Vui lòng thử lại hoặc gọi chi nhánh.
            </p>
          ) : slots.length === 0 ? (
            <p className="booking-hint" role="status">
              {guestCount >= MIN_GUESTS
                ? 'Ngày này không còn khung giờ phù hợp. Vui lòng chọn ngày khác.'
                : 'Chọn số khách để xem khung giờ.'}
            </p>
          ) : (
            <div
              className="booking-slots"
              role="group"
              aria-label="Chọn khung giờ"
            >
              {slots.map((slot) => (
                <button
                  key={slot.start}
                  type="button"
                  className={`booking-slot${selectedSlot === slot.start ? ' selected' : ''}`}
                  aria-pressed={selectedSlot === slot.start}
                  onClick={() => setSelectedSlot(slot.start)}
                >
                  <span className="slot-time">
                    {formatSlotTime(slot.start)}
                  </span>
                  <span className="slot-left">còn {slot.remaining} bàn</span>
                </button>
              ))}
            </div>
          )}
          {fieldErrors.reservationTime ? (
            <p className="booking-error" role="alert">
              {fieldErrors.reservationTime}
            </p>
          ) : null}
        </fieldset>

        <div className="booking-row">
          <div className="booking-field">
            <label htmlFor="name">Tên của bạn</label>
            <input
              id="name"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              autoComplete="name"
              required
            />
            {fieldErrors.customerName ? (
              <p className="booking-error" role="alert">
                {fieldErrors.customerName}
              </p>
            ) : null}
          </div>
          <div className="booking-field">
            <label htmlFor="phone">Số điện thoại</label>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              value={customerPhone}
              onChange={(event) => setCustomerPhone(event.target.value)}
              autoComplete="tel"
              required
            />
            {fieldErrors.customerPhone ? (
              <p className="booking-error" role="alert">
                {fieldErrors.customerPhone}
              </p>
            ) : null}
          </div>
        </div>

        <div className="booking-field">
          <label htmlFor="note">Ghi chú (không bắt buộc)</label>
          <textarea
            id="note"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Bàn gần cửa sổ, có trẻ nhỏ, dịp kỷ niệm…"
          />
        </div>

        <label className="booking-consent">
          <input
            type="checkbox"
            checked={marketingConsent}
            onChange={(event) => setMarketingConsent(event.target.checked)}
          />
          Tôi đồng ý nhận ưu đãi qua số điện thoại này.
        </label>

        {formError ? (
          <p className="booking-error" role="alert">
            {formError}
          </p>
        ) : null}

        <button type="submit" className="cta dark" disabled={!canSubmit}>
          {create.isPending ? 'Đang gửi…' : 'Gửi yêu cầu đặt bàn'}
        </button>
        <p className="booking-hint booking-fineprint">
          Chưa cần thanh toán. Quán xác nhận qua điện thoại; nếu cần đổi hoặc
          huỷ, bạn gọi lại chi nhánh.
        </p>
      </form>
    </section>
  );
}
