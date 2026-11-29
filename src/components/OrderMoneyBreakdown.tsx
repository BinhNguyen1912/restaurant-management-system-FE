import { formatCurrency } from '@/lib/utils';
import { T } from '@/components/t';

export type OrderMoneyBreakdownProps = {
  subtotal: number;
  discountTotal?: number;
  serviceChargeAmount: number;
  serviceChargeRate?: number;
  taxTotal: number;
  taxRate?: number;
  pricesIncludeTax?: boolean;
  grandTotal: number;
  /** hiện dòng tổng to hơn (giỏ hàng/thanh toán) */
  emphasizeTotal?: boolean;
  /**
   * Đơn gọi cả món chịu mức VAT khác nhau (bia 10% + đồ ăn 8%). Khi đó KHÔNG in một mức bên cạnh
   * số thuế: con số tổng là của nhiều mức, ghi "VAT 8%" lên đó là nói sai. Bảng chi tiết theo mức
   * nằm trên phiếu tính tiền.
   */
  mixedTaxRates?: boolean;
};

/**
 * Breakdown tiền dùng chung: Tạm tính → Giảm giá → Phí phục vụ → VAT → Tổng.
 * Thuế hiển thị rõ là "đã gồm trong giá" hay "cộng thêm" để khách không thắc mắc.
 */
export default function OrderMoneyBreakdown({
  subtotal,
  discountTotal = 0,
  serviceChargeAmount,
  serviceChargeRate,
  taxTotal,
  taxRate,
  pricesIncludeTax,
  grandTotal,
  emphasizeTotal,
  mixedTaxRates,
}: OrderMoneyBreakdownProps) {
  return (
    <div className="grid gap-1 text-sm">
      <div className="flex justify-between">
        <span className="text-muted-foreground"><T>Tạm tính</T></span>
        <span>{formatCurrency(subtotal)}</span>
      </div>

      {discountTotal > 0 ? (
        <div className="flex justify-between text-emerald-600">
          <span><T>Giảm giá</T></span>
          <span>-{formatCurrency(discountTotal)}</span>
        </div>
      ) : null}

      {serviceChargeAmount > 0 ? (
        <div className="flex justify-between">
          <span className="text-muted-foreground">
            Phí phục vụ{serviceChargeRate ? ` (${serviceChargeRate}%)` : ''}
          </span>
          <span>{formatCurrency(serviceChargeAmount)}</span>
        </div>
      ) : null}

      {taxTotal > 0 ? (
        <div className="flex justify-between">
          <span className="text-muted-foreground">
            {mixedTaxRates
              ? 'VAT (nhiều mức — xem phiếu tính tiền)'
              : `VAT${taxRate ? ` ${taxRate}%` : ''}${
                  pricesIncludeTax ? ' (đã gồm trong giá)' : ' (cộng thêm)'
                }`}
          </span>
          <span>{formatCurrency(taxTotal)}</span>
        </div>
      ) : null}

      <div
        className={
          emphasizeTotal
            ? 'mt-1 flex justify-between border-t pt-2 text-base font-bold'
            : 'mt-1 flex justify-between border-t pt-2 font-semibold'
        }
      >
        <span><T>Tổng cộng</T></span>
        <span className="text-red-600">{formatCurrency(grandTotal)}</span>
      </div>
    </div>
  );
}
