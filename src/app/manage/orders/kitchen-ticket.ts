import { KitchenTicketType } from '@/apiRequest/kitchen';

/**
 * Phiếu bếp — in ngay khi bấm "Gửi bếp".
 *
 * Vì sao là một tài liệu HTML tự chứa (giống `receipt-html.ts` của phiếu tính tiền): cùng một nội
 * dung phải ra được ở cửa sổ in của trình duyệt và ở máy in nhiệt của bếp, mà hai bản markup riêng
 * thì sớm muộn bản in khác bản xem trước.
 *
 * KHÔNG có giá, không thuế, không tổng tiền: bếp không dùng mấy số đó, mà phiếu bếp dán ở chỗ ai
 * cũng đọc được.
 */

const esc = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const sentAtText = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
};

export const buildKitchenTicketHtml = (ticket: KitchenTicketType): string => {
  const rows = ticket.items
    .map(
      (item) => `
        <tr>
          <td class="qty">${esc(item.quantity)}</td>
          <td>
            <div class="name">${esc(item.productName)}</div>
            ${item.skuValue ? `<div class="sku">${esc(item.skuValue)}</div>` : ''}
          </td>
        </tr>`,
    )
    .join('');

  const place = ticket.tableName ? `Bàn ${ticket.tableName}` : 'Mang về';

  return `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <title>Phiếu bếp #${esc(ticket.orderId)}</title>
    <style>
      @page { size: 80mm auto; margin: 4mm; }
      * { box-sizing: border-box; }
      body {
        font-family: "Segoe UI", Arial, sans-serif;
        color: #000;
        margin: 0;
        padding: 0;
        width: 72mm;
      }
      .center { text-align: center; }
      .title { font-size: 18px; font-weight: 700; letter-spacing: 1px; margin: 0 0 2mm; }
      .branch { font-size: 12px; margin: 0 0 2mm; }
      .place { font-size: 22px; font-weight: 700; margin: 2mm 0; }
      .meta { font-size: 11px; line-height: 1.5; }
      hr { border: none; border-top: 1px dashed #000; margin: 3mm 0; }
      table { width: 100%; border-collapse: collapse; }
      td { vertical-align: top; padding: 1mm 0; }
      td.qty { width: 14mm; font-size: 22px; font-weight: 700; }
      .name { font-size: 15px; font-weight: 600; line-height: 1.25; }
      .sku { font-size: 11px; }
      .foot { font-size: 11px; margin-top: 3mm; text-align: center; }
    </style>
  </head>
  <body>
    <p class="title center">PHIẾU BẾP</p>
    <p class="branch center">${esc(ticket.branchName)}</p>
    <p class="place center">${esc(place)}</p>
    <div class="meta">
      <div>Đơn: #${esc(ticket.orderId)}${ticket.guestName ? ` · ${esc(ticket.guestName)}` : ''}</div>
      <div>Giờ gửi: ${esc(sentAtText(ticket.sentAt))}</div>
      ${ticket.sentByName ? `<div>Người gửi: ${esc(ticket.sentByName)}</div>` : ''}
    </div>
    <hr />
    <table><tbody>${rows}</tbody></table>
    <hr />
    <p class="foot">${esc(ticket.items.length)} dòng món</p>
    <script>window.onload = function () {}</script>
  </body>
</html>`;
};

/** Mở cửa sổ in của trình duyệt với phiếu bếp vừa sinh. */
export const printKitchenTicket = (ticket: KitchenTicketType): boolean =>
  openTicketWindow(buildKitchenTicketHtml(ticket));

/**
 * In lại phiếu bếp của MỘT ĐƠN từ màn hình bếp.
 *
 * `sentByName` để trống: người in lại không phải người gửi bếp, ghi tên họ vào phiếu là sai lịch
 * sử. Giờ in là giờ của chính lần in này.
 */
export const printKitchenCard = (
  card: Omit<KitchenTicketType, 'sentByName'>,
): boolean =>
  openTicketWindow(buildKitchenTicketHtml({ ...card, sentByName: '' }));

const openTicketWindow = (html: string): boolean => {
  const printWindow = window.open('', '_blank', 'width=420,height=680');
  if (!printWindow) return false;
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 300);
  return true;
};
