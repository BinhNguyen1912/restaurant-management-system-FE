import { PurchaseOrderStatusType } from '@/apiRequest/purchaseOrder';

/**
 * Nhãn trạng thái đơn mua (vé #08).
 *
 * Khoá i18n là câu tiếng Việt (bản gốc) — cùng quy ước với phần còn lại của màn hình quản lý.
 */
export const PURCHASE_ORDER_STATUS_LABEL_KEY: Record<
  PurchaseOrderStatusType,
  string
> = {
  DRAFT: 'Nháp',
  ORDERED: 'Đã đặt',
  PARTIALLY_RECEIVED: 'Nhận một phần',
  RECEIVED: 'Nhận đủ',
  CLOSED: 'Đã đóng',
  CANCELLED: 'Đã huỷ',
};

export const statusVariant = (status: PurchaseOrderStatusType) => {
  switch (status) {
    case 'RECEIVED':
      return 'default' as const;
    case 'PARTIALLY_RECEIVED':
      return 'outline' as const;
    case 'CANCELLED':
      return 'destructive' as const;
    default:
      return 'secondary' as const;
  }
};

/** Trạng thái còn nhận hàng được — khớp `RECEIVABLE_STATUSES` của BE */
export const canReceive = (status: PurchaseOrderStatusType) =>
  status === 'ORDERED' || status === 'PARTIALLY_RECEIVED';
