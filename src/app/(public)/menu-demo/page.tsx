import { redirect } from 'next/navigation';

/**
 * `/menu-demo` từng render `MenuOrderDemo` — một bộ món **hardcode** (giá, ảnh, biến thể đều bịa,
 * không gọi API lần nào). Trang đó nằm công khai nên ai mở cũng thấy món và giá không tồn tại trong
 * DB, trong khi thực đơn thật đã có sẵn ở hai nơi lấy từ `GET /product`:
 *
 *  - `/` → khối `#menu` (công khai, tái sử dụng `FoodCarousel`), và
 *  - `/guest/menu` (đầy đủ, cần đăng nhập khách).
 *
 * Chuyển về `/#menu` chứ không phải `/guest/menu`: người mở đường dẫn này thường không có phiên
 * khách, và middleware đẩy `/guest/*` sang trang đăng nhập — redirect tới đó là đổi một trang sai dữ
 * liệu lấy một trang lỗi đăng nhập.
 */
export default function MenuDemoPage() {
  redirect('/#menu');
}
