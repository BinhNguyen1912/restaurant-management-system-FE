import { SplitPartReceiptType } from '@/app/ValidationSchemas/order-split.schema';

/**
 * Phiếu của MỘT PHẦN tách hoá đơn, dựng thành tài liệu HTML tự chứa (inline CSS).
 *
 * Vì sao không dùng `window.print()` trên trang quản trị: cách đó in **cả khung quản trị**
 * (navbar, nút, bảng của màn hình) — phiếu in ra bị cắt mép và có cả nút bấm. Phiếu phải là
 * một tài liệu riêng, cùng nguồn với bản xem trước để bản in không lệch bản xem.
 */

const esc = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const money = (value: number): string =>
  `${new Intl.NumberFormat('vi-VN').format(Number(value) || 0)}đ`;

const issuedAtText = (iso: string): string => {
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

export function buildSplitReceiptHtml(receipt: SplitPartReceiptType): string {
  const allocations = receipt.allocations
    .map((allocation) => {
      const lines = (allocation.lines ?? [])
        .map(
          (line) => `
            <tr>
              <td>
                <span class="name">${esc(line.productName)}</span>
                ${line.skuValue ? `<span class="sku">${esc(line.skuValue)}</span>` : ''}
              </td>
              <td class="num">${line.quantity}</td>
              <td class="num">${money(line.unitPrice)}</td>
              <td class="num">${money(line.amount)}</td>
            </tr>`,
        )
        .join('');
      // Chia đều theo khách: `lines` rỗng vì tiền không quy được về món nào.
      const sharedNote = (allocation.lines ?? []).length
        ? ''
        : `<tr><td colspan="4" class="muted">Chia đều theo số khách</td></tr>`;
      const totals = `
        <tr class="sub">
          <td colspan="2" class="muted">Đơn #${esc(allocation.orderId)}</td>
          <td colspan="2" class="num muted">
            Tạm tính ${money(allocation.subtotal)}
            · VAT ${money(allocation.taxTotal)}
            ${Number(allocation.discountTotal) > 0 ? ` · Giảm ${money(allocation.discountTotal)}` : ''}
            ${Number(allocation.serviceChargeAmount) > 0 ? ` · Phí DV ${money(allocation.serviceChargeAmount)}` : ''}
          </td>
        </tr>`;
      return lines + sharedNote + totals;
    })
    .join('');

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Phiếu ${esc(receipt.code)} — phần ${receipt.partIndex}/${receipt.partCount}</title>
<style>
  @page { size: A5; margin: 10mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0 auto;
    padding: 8px;
    max-width: 148mm;
    font-family: -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    font-size: 13px;
    line-height: 1.45;
    color: #111;
    background: #fff;
  }
  .head { text-align: center; padding-bottom: 10px; border-bottom: 1px dashed #9ca3af; }
  .head img { max-height: 60px; max-width: 160px; object-fit: contain; margin-bottom: 6px; }
  .shop-name { font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: .3px; }
  .muted { color: #4b5563; font-size: 12px; }
  .title { text-align: center; margin: 12px 0 2px; }
  .title h1 { font-size: 15px; margin: 0; text-transform: uppercase; letter-spacing: 1px; }
  .meta { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 12px; color: #4b5563; margin-top: 6px; }
  .customer { margin: 10px 0 4px; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; table-layout: fixed; }
  thead th {
    font-size: 11px; text-transform: uppercase; color: #4b5563;
    border-bottom: 1px solid #111; padding: 4px 2px; text-align: left;
  }
  tbody td { padding: 5px 2px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  tbody tr:last-child td { border-bottom: none; }
  .num { text-align: right; white-space: nowrap; width: 22%; }
  thead th.num { text-align: right; }
  .name { display: block; }
  .sku { display: block; font-size: 11px; color: #6b7280; }
  tr.sub td { border-bottom: 1px dashed #d1d5db; }
  /* Dòng tạm tính của từng đơn: cho phép xuống dòng, nếu không sẽ tràn mép phải tờ A5 */
  tr.sub td.num { white-space: normal; width: auto; text-align: right; line-height: 1.35; }
  .total { display: flex; justify-content: space-between; align-items: baseline; gap: 12px;
    border-top: 2px solid #111; margin-top: 10px; padding-top: 8px; font-size: 16px; font-weight: 700; }
  .foot { margin-top: 16px; padding-top: 8px; border-top: 1px dashed #9ca3af; text-align: center; font-size: 11px; color: #6b7280; }
  .foot .thanks { color: #111; font-size: 12px; font-weight: 600; margin-bottom: 4px; }
  @media print {
    body { padding: 0; }
    thead { display: table-header-group; }
    tr, .total { break-inside: avoid; }
  }
</style>
</head>
<body>
  <div class="head">
    ${receipt.branch.logo ? `<img src="${esc(receipt.branch.logo)}" alt="${esc(receipt.branch.name)}" />` : ''}
    <div class="shop-name">${esc(receipt.branch.name)}</div>
    ${receipt.branch.address ? `<div class="muted">${esc(receipt.branch.address)}</div>` : ''}
    ${receipt.branch.phone ? `<div class="muted">ĐT: ${esc(receipt.branch.phone)}</div>` : ''}
  </div>

  <div class="title">
    <h1>Phiếu tách hoá đơn</h1>
    <div class="muted">Số phiếu: ${esc(receipt.code)}</div>
  </div>

  <div class="meta">
    <span>Phần ${receipt.partIndex}/${receipt.partCount}</span>
    <span>${esc(issuedAtText(receipt.issuedAt))}</span>
  </div>

  <div class="customer">
    <strong>Khách:</strong> ${esc(receipt.guestName ?? 'Khách vãng lai')}
  </div>

  <table>
    <thead>
      <tr>
        <th>Món</th>
        <th class="num">SL</th>
        <th class="num">Đơn giá</th>
        <th class="num">Thành tiền</th>
      </tr>
    </thead>
    <tbody>${allocations}
    </tbody>
  </table>

  <div class="total"><span>Tổng phần này</span><span>${money(receipt.amount)}</span></div>

  <div class="foot">
    <div class="thanks">Cảm ơn Quý khách và hẹn gặp lại</div>
    <div>Phiếu nội bộ — không thay thế hoá đơn điện tử.</div>
  </div>
</body>
</html>`;
}

/** Mở cửa sổ in của trình duyệt với đúng tài liệu phiếu, không kèm giao diện quản trị. */
export function printSplitReceipt(receipt: SplitPartReceiptType): boolean {
  const printWindow = window.open('', '_blank', 'width=560,height=800');
  if (!printWindow) return false;
  printWindow.document.open();
  printWindow.document.write(buildSplitReceiptHtml(receipt));
  printWindow.document.close();
  printWindow.focus();
  // chờ logo tải xong, nếu không phiếu in ra thiếu đầu
  setTimeout(() => printWindow.print(), 400);
  return true;
}

export const splitReceiptFileName = (receipt: SplitPartReceiptType): string =>
  `phieu-tach-${receipt.code}-phan-${receipt.partIndex}.html`;
