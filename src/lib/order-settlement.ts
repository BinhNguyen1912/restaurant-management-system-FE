import { OrderStatus } from '@/app/constants/type';

/**
 * Đơn đã thu tiền hay chưa — MỘT chỗ trả lời, dùng cho mọi màn hình.
 *
 * Vì sao không hỏi `order.status`: `COMPLETED` chỉ có nghĩa "bếp đã lên món xong", đứng TRƯỚC
 * `PAID` trong bảng chuyển trạng thái, nên đơn vừa được bưng ra bàn vẫn CHƯA thu đồng nào
 * (BE gọi tập này là `UNPAID_ORDER_STATUSES`). Hai màn hình từng coi `COMPLETED` là đã trả và cùng
 * sai một kiểu: màn khách cộng tiền đơn còn nợ vào "Đã thanh toán", màn quản lý bỏ đơn đó khỏi danh
 * sách chờ thu. Dữ liệu dev có đơn `COMPLETED` với payment `PENDING` 26.250đ để tái hiện.
 *
 * `payment.status` mới là sự thật về tiền:
 *  - `SUCCESS` — đã thu;
 *  - `PARTIALLY_REFUNDED` — đã thu rồi hoàn một phần, vẫn tính là đã thu (phần hoàn có bút toán riêng);
 *  - `PENDING`/`FAILED` — chưa thu;
 *  - không có payment — chưa thu.
 *
 * `Order.status === PAID` vẫn là đã thu: thu tiền mặt ghi thẳng trạng thái này.
 */
export function isOrderSettled(order: {
  status?: string;
  payment?: { status?: string } | null;
}): boolean {
  if (order.status === OrderStatus.PAID) return true;
  const paymentStatus = order.payment?.status;
  return paymentStatus === 'SUCCESS' || paymentStatus === 'PARTIALLY_REFUNDED';
}
