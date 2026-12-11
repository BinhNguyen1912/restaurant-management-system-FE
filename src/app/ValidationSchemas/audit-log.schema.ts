import { z } from 'zod';

/**
 * Nhật ký thao tác nhạy cảm (BE ticket #10). Chỉ đọc — không có API sửa/xoá.
 */
export const auditLogSchema = z.object({
  id: z.number(),
  actorId: z.number().nullable(),
  actorRole: z.string().nullable(),
  actorName: z.string().nullable(),
  action: z.enum([
    'ORDER_CANCELLED',
    // huỷ MỘT MÓN của đơn đang mở
    'ORDER_ITEM_VOIDED',
    'ORDER_DISCOUNT_CHANGED',
    'ORDER_PRICE_CHANGED',
    'PRODUCT_PRICE_CHANGED',
    'PAYMENT_REFUNDED',
    // cấp phiếu tính tiền cho khách
    'INVOICE_ISSUED',
    // thay đổi QUYỀN TRUY CẬP
    'ROLE_PERMISSIONS_CHANGED',
    'ROLE_CREATED',
    'ROLE_DELETED',
    'USER_ACCESS_CHANGED',
    'STOCK_RECEIVED',
    'LOGIN_LOCKED',
    'POINTS_REDEEMED',
    'CONSENT_RECORDED',
    'CUSTOMER_ANONYMIZED',
    'CUSTOMER_NOTE_UPDATED',
    'TWO_FACTOR_ENABLED',
    'TWO_FACTOR_DISABLED',
    'TWO_FACTOR_RESET',
  ]),
  entityType: z.enum([
    'ORDER',
    'INVOICE',
    'PRODUCT',
    'SKU',
    'PAYMENT',
    'ROLE',
    'USER',
    'INGREDIENT',
  ]),
  entityId: z.number(),
  before: z.any().nullable(),
  after: z.any().nullable(),
  reason: z.string().nullable(),
  branchId: z.number().nullable(),
  createdAt: z.string(),
});
export type AuditLogType = z.infer<typeof auditLogSchema>;

export const auditLogListSchema = z.object({
  message: z.string(),
  data: z.array(auditLogSchema),
  totalItems: z.number(),
  page: z.number(),
  limit: z.number(),
});
export type AuditLogListTypeRes = z.infer<typeof auditLogListSchema>;
