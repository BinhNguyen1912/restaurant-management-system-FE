import type { Metadata } from 'next';
import EditorialChrome from '@/app/(public)/_home/editorial-chrome';
import BookingForm from '@/app/(public)/_home/booking-form';

/**
 * Đặt bàn công khai. Nằm trong nhóm route editorial (xem `_home/editorial-routes.ts`) để dùng chung
 * thanh điều hướng và chân trang với `/` — khách đi từ trang chủ sang không thấy đổi giao diện.
 *
 * Server component: chỉ phần form cần state. Metadata ở đây để trang có tiêu đề riêng khi chia sẻ.
 */
export const metadata: Metadata = {
  title: 'Đặt bàn — Qrder',
  description:
    'Chọn chi nhánh, ngày và khung giờ còn bàn. Qrder xác nhận qua điện thoại trước giờ hẹn.',
};

export default function BookingPage() {
  return (
    <EditorialChrome>
      <BookingForm />
    </EditorialChrome>
  );
}
