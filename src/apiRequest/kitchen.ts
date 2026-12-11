import http from '@/lib/http';

/**
 * Màn hình bếp (vé #11, F5).
 *
 * `GET /kitchen/items` là SNAPSHOT — nguồn sự thật. Socket chỉ giúp màn hình khỏi phải hỏi lại liên
 * tục; mất mạng rồi vào lại thì phải gọi lại endpoint này, không dựng lại trạng thái từ chuỗi sự kiện.
 */
export type KitchenItemStatusType = 'PENDING' | 'COOKING' | 'READY';

export type KitchenItemType = {
  id: number;
  orderId: number;
  /** trạng thái đơn: bếp cần biết đơn đã huỷ/đã thu để không làm tiếp */
  orderStatus: string;
  branchId: number;
  tableName: string | null;
  guestName: string | null;
  productName: string;
  skuValue: string;
  quantity: number;
  kitchenStatus: KitchenItemStatusType;
  sentToKitchenAt: string;
};

export type KitchenSnapshotType = {
  items: KitchenItemType[];
  counts: Record<KitchenItemStatusType, number>;
  /** giờ của QUÁN: màn hình đếm "chờ bao lâu" theo đồng hồ này, không theo đồng hồ máy tính bảng */
  serverTime: string;
  /** chi nhánh của bảng này — màn hình bếp luôn thuộc đúng một chi nhánh, không có "mọi chi nhánh" */
  branchId: number;
};

export type KitchenTicketType = {
  orderId: number;
  tableName: string | null;
  guestName: string | null;
  branchName: string;
  sentAt: string;
  sentByName: string;
  items: {
    id: number;
    productName: string;
    skuValue: string;
    quantity: number;
  }[];
};

export type SendToKitchenBodyType = { itemIds?: number[] };

const prefix = '/kitchen';

const unwrapData = <T>(response: {
  payload: { message: string; data: T } | null;
}): T => {
  if (response.payload === null) throw new Error('Error.EmptyPayload');
  return response.payload.data;
};

export const kitchenApiRequest = {
  snapshot: async (branchId?: number) => {
    const query = branchId ? `?branchId=${branchId}` : '';
    return unwrapData(
      await http.get<{ message: string; data: KitchenSnapshotType }>(
        `${prefix}/items${query}`,
      ),
    );
  },
  updateStatus: async (itemId: number, status: KitchenItemStatusType) =>
    unwrapData(
      await http.patch<{ message: string; data: KitchenItemType }>(
        `${prefix}/items/${itemId}/status`,
        { status },
      ),
    ),
  send: async (orderId: number, body: SendToKitchenBodyType = {}) =>
    unwrapData(
      await http.post<{
        message: string;
        data: { items: KitchenItemType[]; ticket: KitchenTicketType };
      }>(`${prefix}/orders/${orderId}/send`, body),
    ),
  /**
   * "Đã lên món": phục vụ bưng món ra bàn → đơn `COMPLETED`.
   *
   * Tách khỏi `updateStatus('READY')`: bếp báo món xong, phục vụ báo món đã tới bàn. Trả về
   * `orderStatus` để màn hình biết đơn có thật sự chốt được hay còn món chưa xong.
   */
  serve: async (orderId: number) =>
    unwrapData(
      await http.post<{
        message: string;
        data: {
          orderId: number;
          orderStatus: string | null;
          items: KitchenItemType[];
        };
      }>(`${prefix}/orders/${orderId}/serve`, {}),
    ),
};
