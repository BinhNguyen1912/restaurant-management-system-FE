import { z } from 'zod';

/**
 * Phiếu tính tiền (bản in cho khách) — KHÔNG phải hoá đơn điện tử có mã của cơ quan thuế.
 * Hợp đồng với BE: `src/routes/invoice/invoice.model.ts`.
 */

export const invoiceBranchSnapshotSchema = z.object({
  name: z.string(),
  address: z.string(),
  logo: z.string().nullable(),
  phone: z.string().nullable(),
  taxCode: z.string().nullable(),
  pricesIncludeTax: z.boolean(),
});

export const invoiceLineSnapshotSchema = z.object({
  productName: z.string(),
  skuValue: z.string(),
  quantity: z.number(),
  unitPrice: z.number(),
  amount: z.number(),
  /** VAT (%) của chính dòng này — null = phiếu cũ, dùng `taxRate` của phiếu */
  taxRate: z.number().nullable().optional(),
});

/**
 * Thuế tách theo TỪNG MỨC: đơn gọi bia (10%) và cơm (8%) in ra hai dòng VAT.
 * Phiếu cũ chưa có bảng này thì mảng rỗng, FE quay về hiện một dòng như trước.
 */
export const invoiceTaxLineSchema = z.object({
  rate: z.number(),
  base: z.number(),
  tax: z.number(),
});

export const invoiceSchema = z.object({
  id: z.number(),
  branchId: z.number(),
  orderId: z.number(),
  code: z.string(),
  customerName: z.string(),
  customerPhone: z.string().nullable(),
  subtotal: z.number(),
  discountTotal: z.number(),
  serviceChargeAmount: z.number(),
  taxRate: z.number(),
  taxTotal: z.number(),
  tipAmount: z.number(),
  grandTotal: z.number(),
  currency: z.string(),
  branchSnapshot: invoiceBranchSnapshotSchema,
  itemsSnapshot: z.array(invoiceLineSnapshotSchema),
  taxLines: z.array(invoiceTaxLineSchema).default([]),
  note: z.string().nullable(),
  issuedAt: z.string(),
  issuedById: z.number().nullable(),
});

export const issueInvoiceBodySchema = z.object({
  orderId: z.number(),
  customerName: z
    .string()
    .trim()
    .min(1, 'Tên khách không được để trống')
    .max(255),
  /** tuỳ chọn: khách vãng lai không có SĐT vẫn in được phiếu */
  customerPhone: z.string().trim().max(32).optional(),
  note: z.string().trim().max(255).optional(),
});

export const voidOrderItemBodySchema = z.object({
  reason: z.string().trim().min(1, 'Huỷ món phải ghi lý do').max(255),
});

export type InvoiceType = z.infer<typeof invoiceSchema>;
export type InvoiceBranchSnapshotType = z.infer<
  typeof invoiceBranchSnapshotSchema
>;
export type InvoiceLineSnapshotType = z.infer<typeof invoiceLineSnapshotSchema>;
export type IssueInvoiceBodyType = z.infer<typeof issueInvoiceBodySchema>;
export type VoidOrderItemBodyType = z.infer<typeof voidOrderItemBodySchema>;
