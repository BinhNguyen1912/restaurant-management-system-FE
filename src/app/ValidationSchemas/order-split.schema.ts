/** Tách hoá đơn (ticket #05) — hình dạng dữ liệu BE trả về. */

export type SplitMode = 'BY_ITEMS' | 'BY_GUESTS';

export type SplitAllocationLine = {
  itemId: number;
  productName: string;
  skuValue: string;
  quantity: number;
  unitPrice: number;
  amount: number;
};

/** Tiền của một phần TRÊN MỘT đơn — sổ và phiếu vẫn gắn theo đơn */
export type SplitAllocation = {
  orderId: number;
  subtotal: number;
  discountTotal: number;
  serviceChargeAmount: number;
  taxTotal: number;
  grandTotal: number;
  /** null = chia đều theo khách: tiền không quy được về món nào */
  lines: SplitAllocationLine[] | null;
};

export type OrderSplitPartType = {
  id: number;
  partIndex: number;
  amount: number;
  status: 'PENDING' | 'PAID';
  paidAt: string | null;
  allocations: SplitAllocation[];
  paymentRefs: { orderId: number; paymentId: number }[] | null;
};

export type OrderSplitType = {
  id: number;
  branchId: number;
  guestId: number | null;
  mode: SplitMode;
  partCount: number;
  totalAmount: number;
  status: 'OPEN' | 'COMPLETED' | 'CANCELLED';
  createdAt: string;
  completedAt: string | null;
  parts: OrderSplitPartType[];
};

export type SplitPartReceiptType = {
  code: string;
  issuedAt: string;
  branch: {
    name: string;
    address: string;
    phone: string | null;
    logo: string | null;
  };
  guestName: string | null;
  partIndex: number;
  partCount: number;
  amount: number;
  allocations: SplitAllocation[];
};

export type CreateOrderSplitBody = {
  guestId: number;
  mode: SplitMode;
  partCount?: number;
  selections?: {
    orderId: number;
    items: { itemId: number; quantity: number }[];
  }[];
};
