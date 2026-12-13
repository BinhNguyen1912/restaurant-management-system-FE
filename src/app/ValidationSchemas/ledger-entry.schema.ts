import { z } from 'zod';

export const ledgerRefTypeSchema = z.enum([
  'ORDER_PAID_CASH',
  'ORDER_PAID_VNPAY',
  'RESERVATION_DEPOSIT',
  'RESERVATION_DEPOSIT_FORFEIT',
  'RESERVATION_DEPOSIT_REFUND',
  'DEPOSIT_SETTLED',
  'REFUND',
  'REVERSAL',
  'CASH_VARIANCE',
  'VNPAY_SETTLEMENT',
  'ORDER_COGS',
  'CASH_MOVEMENT',
  'SHIFT_OPENING_FLOAT',
  'STOCK_ADJUSTMENT',
  'ORDER_PAID_STAFF_ACCOUNT',
  'STAFF_RECEIVABLE_SETTLE',
  'ORDER_INVENTORY_RECEIPT',
]);
export type LedgerRefTypeValue = z.infer<typeof ledgerRefTypeSchema>;

export const ledgerEntryStatusSchema = z.enum(['DRAFT', 'POSTED']);

export const ledgerLineSchema = z.object({
  id: z.number(),
  accountCode: z.string(),
  accountName: z.string(),
  direction: z.enum(['DEBIT', 'CREDIT']),
  amount: z.number(),
  orderId: z.number().nullable(),
  paymentId: z.number().nullable(),
});
export type LedgerLineTypeRes = z.infer<typeof ledgerLineSchema>;

export const ledgerEntrySchema = z.object({
  id: z.number(),
  branchId: z.number(),
  occurredAt: z.string(),
  refType: ledgerRefTypeSchema,
  refId: z.number(),
  memo: z.string().nullable(),
  currency: z.string(),
  idempotencyKey: z.string(),
  status: ledgerEntryStatusSchema,
  postedAt: z.string().nullable(),
  reversalOfId: z.number().nullable(),
  debitTotal: z.number(),
  creditTotal: z.number(),
  balanced: z.boolean(),
  lines: z.array(ledgerLineSchema),
});
export type LedgerEntryTypeRes = z.infer<typeof ledgerEntrySchema>;

export const ledgerEntryListSchema = z.object({
  data: z.array(ledgerEntrySchema),
  totalItems: z.number(),
  totalPages: z.number(),
  page: z.number(),
  limit: z.number(),
  totals: z.object({
    debit: z.number(),
    credit: z.number(),
    difference: z.number(),
  }),
});
export type LedgerEntryListTypeRes = z.infer<typeof ledgerEntryListSchema>;

export const ledgerIntegritySchema = z.object({
  ok: z.boolean(),
  totalDebit: z.number(),
  totalCredit: z.number(),
  difference: z.number(),
  postedEntries: z.number(),
  draftEntries: z.number(),
  lineCount: z.number(),
  unbalancedEntries: z.number(),
  staleDrafts: z.number(),
  paidPaymentsWithoutEntry: z.number(),
  /** Những khoản đã thu tiền mà sổ chưa ghi (tối đa 50 dòng mới nhất) */
  unpostedPayments: z
    .array(
      z.object({
        id: z.number(),
        amount: z.number(),
        method: z.string().nullable(),
        paidAt: z.string().nullable(),
        branchId: z.number(),
        orderId: z.number().nullable(),
      }),
    )
    .default([]),
  checkedAt: z.string(),
});
export type LedgerIntegrityTypeRes = z.infer<typeof ledgerIntegritySchema>;

export const LEDGER_REF_TYPE_LABEL: Record<LedgerRefTypeValue, string> = {
  ORDER_PAID_CASH: 'Thu tiền mặt',
  ORDER_PAID_VNPAY: 'Thu VNPay',
  RESERVATION_DEPOSIT: 'Cọc đặt bàn',
  RESERVATION_DEPOSIT_FORFEIT: 'Phạt cọc đặt bàn',
  RESERVATION_DEPOSIT_REFUND: 'Hoàn cọc đặt bàn',
  DEPOSIT_SETTLED: 'Chốt cọc',
  REFUND: 'Hoàn tiền',
  REVERSAL: 'Bút toán đảo',
  CASH_VARIANCE: 'Lệch két',
  VNPAY_SETTLEMENT: 'VNPay về ngân hàng',
  ORDER_COGS: 'Giá vốn đơn',
  CASH_MOVEMENT: 'Thu/chi tiền mặt',
  SHIFT_OPENING_FLOAT: 'Tiền lẻ đầu ca',
  STOCK_ADJUSTMENT: 'Điều chỉnh kho',
  ORDER_PAID_STAFF_ACCOUNT: 'Thu qua tài khoản nhân viên',
  STAFF_RECEIVABLE_SETTLE: 'Nhân viên nộp lại tiền',
  ORDER_INVENTORY_RECEIPT: 'Nhập hàng về kho',
};

/**
 * Nhãn để hiển thị: loại bút toán backend mới thêm mà FE chưa kịp khai thì hiện mã thô, KHÔNG hiện ô
 * trống. Một ô trống trong cột "Loại nghiệp vụ" đọc ra là "bút toán không rõ nguồn gốc" — đúng thứ
 * làm người đối soát mất niềm tin vào cả trang.
 */
export const ledgerRefTypeLabel = (value: string): string =>
  LEDGER_REF_TYPE_LABEL[value as LedgerRefTypeValue] ?? value;
