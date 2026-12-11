import { InvoiceType } from '@/app/ValidationSchemas/invoice.schema';

/**
 * Dựng phiếu tính tiền thành MỘT tài liệu HTML tự chứa (inline CSS, không fetch gì thêm).
 *
 * Vì sao không phải component React: cùng một nội dung phải ra được ở ba nơi — xem trước trong
 * hộp thoại, in qua cửa sổ in của trình duyệt, và tải về. Ba đường mà ba bản markup riêng thì
 * sớm muộn bản in khác bản xem trước, và người kiểm tra không biết bản nào đúng.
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
  const formatter = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return formatter.format(date);
};

/**
 * HTML phiếu tính tiền. `title` là tiêu đề tab khi mở cửa sổ in.
 *
 * Ghi chú pháp lý in ở chân phiếu là cố ý: phiếu này KHÔNG phải hoá đơn điện tử có mã của cơ quan
 * thuế (NĐ 254/2026/NĐ-CP), nên nó không được trông giống một hoá đơn thay thế nghĩa vụ xuất hoá
 * đơn của nhà hàng.
 */
export function buildReceiptHtml(invoice: InvoiceType): string {
  const branch = invoice.branchSnapshot;
  const vatPercent = Number(invoice.taxRate) || 0;
  /**
   * Thuế hiện theo TỪNG MỨC khi phiếu có bảng `taxLines` nhiều hơn một mức (bia 10% + đồ ăn 8%).
   * Đơn một mức giữ nguyên một dòng như trước — phiếu cũ cũng vậy, vì `taxLines` của chúng rỗng.
   */
  const taxLineGroups = (invoice.taxLines ?? []).filter(
    (line) => Number(line.tax) > 0,
  );
  const multiRate = taxLineGroups.length > 1;
  const taxRows = multiRate
    ? taxLineGroups.map((line) => ({
        label: `VAT ${Number(line.rate)}%${branch.pricesIncludeTax ? ' (đã gồm trong giá)' : ''}`,
        value: Number(line.tax),
      }))
    : [];
  const rows = [
    { label: 'Tiền món', value: invoice.subtotal, always: true },
    {
      label: 'Giảm giá',
      value: -invoice.discountTotal,
      always: Number(invoice.discountTotal) > 0,
    },
    {
      label: 'Phí phục vụ',
      value: invoice.serviceChargeAmount,
      always: Number(invoice.serviceChargeAmount) > 0,
    },
    ...(multiRate
      ? taxRows.map((row) => ({ ...row, always: true }))
      : [
          {
            label:
              vatPercent > 0 && branch.pricesIncludeTax
                ? `VAT ${vatPercent}% (đã gồm trong giá)`
                : `VAT${vatPercent ? ` ${vatPercent}%` : ''}`,
            value: invoice.taxTotal,
            always: Number(invoice.taxTotal) > 0,
          },
        ]),
  ].filter((row) => row.always);

  const lineRows = invoice.itemsSnapshot
    .map((line) => {
      // mức thuế của CHÍNH dòng: khách nhìn phiếu thấy vì sao bia khác cơm
      const rate = Number(line.taxRate ?? vatPercent) || 0;
      const rateText = rate > 0 ? ` · VAT ${rate}%` : '';
      return `
        <tr>
          <td>
            <span class="name">${esc(line.productName)}</span>
            <span class="sku">${esc(line.skuValue)}${esc(rateText)}</span>
          </td>
          <td class="num">${line.quantity}</td>
          <td class="num">${money(line.unitPrice)}</td>
          <td class="num">${money(line.amount)}</td>
        </tr>`;
    })
    .join('');

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Phiếu tính tiền ${esc(invoice.code)}</title>
<style>
  @page { size: A5; margin: 10mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 16px;
    font-family: -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    font-size: 13px;
    color: #111;
    background: #fff;
    width: 100%;
    max-width: 460px;
  }
  .head { text-align: center; padding-bottom: 10px; border-bottom: 1px dashed #9ca3af; }
  .head img { max-height: 64px; max-width: 180px; object-fit: contain; margin-bottom: 6px; }
  .shop-name { font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: .3px; }
  .muted { color: #4b5563; font-size: 12px; }
  .title { text-align: center; margin: 14px 0 4px; }
  .title h1 { font-size: 15px; letter-spacing: 1px; margin: 0; text-transform: uppercase; }
  .meta { display: flex; justify-content: space-between; font-size: 12px; color: #4b5563; margin-top: 6px; }
  .customer { margin: 10px 0; font-size: 13px; }
  .customer div { margin: 2px 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  thead th { font-size: 11px; text-transform: uppercase; color: #4b5563; border-bottom: 1px solid #111; padding: 4px 2px; text-align: left; }
  tbody td { padding: 5px 2px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  tbody td.num, thead th.num { text-align: right; white-space: nowrap; }
  .name { display: block; }
  .sku { display: block; font-size: 11px; color: #6b7280; }
  .totals { margin-top: 10px; }
  .totals .row { display: flex; justify-content: space-between; padding: 3px 0; font-size: 13px; }
  .totals .grand { border-top: 2px solid #111; margin-top: 6px; padding-top: 6px; font-size: 16px; font-weight: 700; }
  .note { margin-top: 10px; font-size: 12px; color: #374151; }
  .foot { margin-top: 16px; padding-top: 8px; border-top: 1px dashed #9ca3af; text-align: center; font-size: 11px; color: #6b7280; }
  .foot .thanks { color: #111; font-size: 12px; font-weight: 600; margin-bottom: 4px; }
</style>
</head>
<body>
  <div class="head">
    ${branch.logo ? `<img src="${esc(branch.logo)}" alt="${esc(branch.name)}" />` : ''}
    <div class="shop-name">${esc(branch.name)}</div>
    ${branch.address ? `<div class="muted">${esc(branch.address)}</div>` : ''}
    ${branch.phone ? `<div class="muted">ĐT: ${esc(branch.phone)}</div>` : ''}
    ${branch.taxCode ? `<div class="muted">MST: ${esc(branch.taxCode)}</div>` : ''}
  </div>

  <div class="title">
    <h1>Phiếu tính tiền</h1>
    <div class="muted">Số phiếu: ${esc(invoice.code)}</div>
  </div>

  <div class="meta">
    <span>Đơn #${invoice.orderId}</span>
    <span>${esc(issuedAtText(invoice.issuedAt))}</span>
  </div>

  <div class="customer">
    <div><strong>Khách hàng:</strong> ${esc(invoice.customerName)}</div>
    ${invoice.customerPhone ? `<div><strong>Điện thoại:</strong> ${esc(invoice.customerPhone)}</div>` : ''}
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
    <tbody>${lineRows}
    </tbody>
  </table>

  <div class="totals">
    ${rows
      .map(
        (row) =>
          `<div class="row"><span>${esc(row.label)}</span><span>${money(row.value)}</span></div>`,
      )
      .join('')}
    <div class="row grand"><span>Tổng cộng</span><span>${money(invoice.grandTotal)}</span></div>
  </div>

  ${invoice.note ? `<div class="note">Ghi chú: ${esc(invoice.note)}</div>` : ''}

  <div class="foot">
    <div class="thanks">Cảm ơn Quý khách và hẹn gặp lại</div>
    <div>Phiếu tính tiền nội bộ — không thay thế hoá đơn điện tử.</div>
    <div>Vui lòng giữ phiếu để đối chiếu khi cần.</div>
  </div>
</body>
</html>`;
}

/** Tên file tải về: số phiếu đã đủ duy nhất trong chi nhánh */
export function receiptFileName(invoice: InvoiceType): string {
  return `phieu-tinh-tien-${invoice.code}.html`;
}
