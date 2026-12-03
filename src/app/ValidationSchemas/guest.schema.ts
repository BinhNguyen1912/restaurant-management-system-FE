import { roleName } from '@/app/constants/role.constant';
import {
  OrderStatus,
  PaymentStatus,
  TypeToOrderStatus,
} from '@/app/constants/type';
import { tableNodeSchema } from '@/app/ValidationSchemas/table-node.schema';
import { create } from 'domain';
import { access } from 'fs';
import z from 'zod';

export const guestSchema = z.object({
  id: z.number(),
  name: z.string().min(2).max(50),
  tableNodeId: z.number(),
  refreshToken: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
  deletedById: z.number().nullable(),
  updatedById: z.number().nullable(),
  createdById: z.number().nullable(),
});
export const guestLoginSchema = guestSchema
  .pick({
    name: true,
    tableNodeId: true,
  })
  .extend({
    token: z.string(),
  });
export const guestParamsSchema = z.object({
  id: z.coerce.number(),
});
export const guestParamsRefeshTokenSchema = z.object({
  refreshToken: z.string(),
});
export const guestLoginResSchema = z.object({
  guest: guestSchema
    .extend({
      role: z.enum([roleName.GUEST]).default('GUEST'),
      tableName: z.string(),
    })
    .omit({
      refreshToken: true,
      refreshTokenExpiresAt: true,
    }),
  accessToken: z.string(),
  refreshToken: z.string(),
});

export const guestOrderItemSchema = z.object({
  id: z.number(),
  productName: z.string(),
  skuValue: z.string(),
  skuId: z.number(),
  orderId: z.number(),
  createdAt: z.string(),
  image: z.string(),
  productId: z.number(),
  productTranslations: z.array(z.any()),
  quantity: z.number(),
  skuPrice: z.number(),
  /** huỷ món tại dòng: dòng ở lại trong đơn nhưng không tính tiền */
  voidedAt: z.string().nullable().optional(),
  voidReason: z.string().nullable().optional(),
  /**
   * Trạng thái của món ở bếp. `null` = chưa gửi bếp.
   *
   * Có trường này thì trang đơn của khách mới hiện được "đang chờ / đang làm / đã xong"; trước đây
   * type không khai nên dữ liệu về tới nhưng bị bỏ.
   */
  kitchenStatus: z.enum(['PENDING', 'COOKING', 'READY']).nullable().optional(),
  sentToKitchenAt: z.string().nullable().optional(),
});

export const guestOrderSchema = z.object({
  id: z.number(),
  guestId: z.number().nullable(),
  reservationId: z.number().nullable(),
  paymentId: z.number(),
  tableNodeId: z.number().nullable(),
  status: z.enum([
    OrderStatus.PENDING,
    OrderStatus.CONFIRMED,
    OrderStatus.PREPARING,
    OrderStatus.READY,
    OrderStatus.COMPLETED,
    OrderStatus.CANCELLED,
    /** Đơn đã thu tiền mặt — thiếu giá trị này thì schema không khớp dữ liệu thật của khách. */
    OrderStatus.PAID,
  ]),
  voucherSnapshotId: z.number().nullable(),
  // Tiền trên đơn — dùng để hiện breakdown (Tạm tính/Phí/VAT/Tổng)
  subtotal: z.number().optional(),
  discountTotal: z.number().optional(),
  serviceChargeRate: z.number().optional(),
  serviceChargeAmount: z.number().optional(),
  taxRate: z.number().optional(),
  taxTotal: z.number().optional(),
  grandTotal: z.number().optional(),
  type: z.enum([
    TypeToOrderStatus.AT_TABLE,
    TypeToOrderStatus.ONLINE,
    TypeToOrderStatus.RESERVATION,
  ]),
  deletedAt: z.string().nullable(),
  createdById: z.number().nullable(),
  updatedById: z.number().nullable(),
  deletedById: z.number().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  payment: z.object({
    method: z.string().nullable(),
    amount: z.string(),
    status: z.enum([
      PaymentStatus.SUCCESS,
      PaymentStatus.FAILED,
      PaymentStatus.PENDING,
      PaymentStatus.REFUNDED,
      PaymentStatus.PARTIALLY_REFUNDED,
    ]),
  }),
  items: z.array(guestOrderItemSchema),
});

export const guestOrdersListSchema = z.object({
  data: z.array(guestOrderSchema),
  limit: z.number(),
  page: z.number(),
  totalItems: z.number(),
  totalPages: z.number(),
});

export const guestOrdersQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().default(10),
  status: z
    .enum([
      OrderStatus.PENDING,
      OrderStatus.CONFIRMED,
      OrderStatus.PREPARING,
      OrderStatus.READY,
      OrderStatus.COMPLETED,
      OrderStatus.CANCELLED,
    ])
    .optional(),
});
export const CreateGuestSchema = guestSchema.pick({
  name: true,
  tableNodeId: true,
});
export const guestListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().default(10),
});
export const callStaffSchema = z.object({
  tableNode: z.object({
    id: z.number(),
    name: z.string(),
  }),
});
export const guestListSchema = z.object({
  data: z.array(
    guestSchema
      .extend({
        tableNode: tableNodeSchema.nullable(),
      })
      .omit({
        refreshToken: true,
        refreshTokenExpiresAt: true,
      }),
  ),
  limit: z.number(),
  page: z.number(),
  totalItems: z.number(),
  totalPages: z.number(),
});

export type guestResLoginType = z.infer<typeof guestLoginResSchema>;
export type GuestOrderItemType = z.infer<typeof guestOrderItemSchema>;
export type GuestOrderType = z.infer<typeof guestOrderSchema>;
export type GuestOrdersListType = z.infer<typeof guestOrdersListSchema>;
export type GuestOrdersQueryType = z.infer<typeof guestOrdersQuerySchema>;
export type CreateGuestType = z.infer<typeof CreateGuestSchema>;
export type GuestType = z.infer<typeof guestSchema>;
export type GuestLoginType = z.infer<typeof guestLoginSchema>;
export type GuestResLoginType = z.infer<typeof guestLoginResSchema>;
export type GuestListQueryType = z.infer<typeof guestListQuerySchema>;
export type GuestListType = z.infer<typeof guestListSchema>;
export type CallStaffType = z.infer<typeof callStaffSchema>;
