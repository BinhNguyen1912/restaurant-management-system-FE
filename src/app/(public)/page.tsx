import type { Metadata } from 'next';
import HomePage from './_home/home-page';

/**
 * Trang chủ.
 *
 * Nội dung dựng lại theo bản bàn giao UI "Qrder Home UI Handoff" (xem
 * `public/qrder-assets/README.md`). Ba khối cũ của trang (/AnimatedImagesWithBg,
 * BananaTreeSection, Logomarquee) đã được thay thế hoàn toàn.
 *
 * Lưu ý còn treo: mọi số liệu, tên chi nhánh và trạng thái trong trang là **minh
 * hoạ** — phải đối chiếu sản phẩm thật trước khi coi đây là nội dung chính thức.
 */
export const metadata: Metadata = {
  title: 'Qrder — Một nhịp cho cả nhà hàng',
  description:
    'Qrder nối khách gọi món, bếp, thu ngân và quản lý trong một luồng. Khám phá luồng vận hành nhà hàng từ gọi món QR đến bếp, thanh toán và quản trị.',
};

export default function Home() {
  return <HomePage />;
}
