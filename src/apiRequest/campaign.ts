import http from '@/lib/http';

/**
 * Chiến dịch quảng cáo (vé #14, F6).
 *
 * Điều quan trọng nhất của module này: **hệ thống không gửi tin**. Không có cổng SMS/email/push, nên
 * "gửi" nghĩa là chốt danh sách người nhận và ghi log từng người; danh sách kèm SĐT được lấy ra để
 * người vận hành gửi qua kênh ngoài. Màn hình phải nói đúng như vậy, không ghi "đã gửi" khi chưa gửi.
 */
export type CampaignSegmentType =
  | 'NEW'
  | 'RETURNING'
  | 'HIGH_SPENDER'
  | 'DORMANT';
export type CampaignChannelType = 'SMS' | 'ZALO' | 'OTHER';

export type CampaignSegmentInfoType = {
  segment: CampaignSegmentType;
  /** phân khúc này dùng tham số nào */
  param: 'days' | 'amount' | 'none';
  /** ngưỡng BE áp dụng khi không nhập — FE hiện đúng con số này, không tự chế */
  defaultValue: number | null;
};

export type CampaignPreviewType = {
  segment: CampaignSegmentType;
  params: { days?: number; amount?: number };
  /** số khách khớp tiêu chí */
  matched: number;
  /** số người THỰC SỰ nhận */
  receivable: number;
  excluded: {
    anonymized: number;
    neverAsked: number;
    revoked: number;
    stale: number;
  };
};

export type CampaignType = {
  id: number;
  name: string;
  message: string;
  segment: CampaignSegmentType;
  segmentDays: number | null;
  segmentAmount: number | null;
  channel: CampaignChannelType;
  previewCount: number;
  recipientCount: number;
  sentAt: string;
};

export type CampaignRecipientContactType = {
  customerId: number;
  name: string;
  phone: string;
  queuedAt: string;
};

export type SendCampaignBodyType = {
  name: string;
  message: string;
  channel: CampaignChannelType;
  segment: CampaignSegmentType;
  days?: number;
  amount?: number;
  /** số người nhận của lần xem trước ngay trước khi bấm gửi — BE đối chiếu, lệch thì 409 */
  expectedCount: number;
};

const prefix = '/campaigns';

const unwrapData = <T>(response: {
  payload: { message: string; data: T } | null;
}): T => {
  if (response.payload === null) throw new Error('Error.EmptyPayload');
  return response.payload.data;
};

export const campaignApiRequest = {
  segments: async () =>
    unwrapData(
      await http.get<{ message: string; data: CampaignSegmentInfoType[] }>(
        `${prefix}/segments`,
      ),
    ),
  preview: async (query: {
    segment: CampaignSegmentType;
    days?: number;
    amount?: number;
  }) => {
    const params = new URLSearchParams({ segment: query.segment });
    if (query.days !== undefined) params.set('days', String(query.days));
    if (query.amount !== undefined) params.set('amount', String(query.amount));
    return unwrapData(
      await http.get<{ message: string; data: CampaignPreviewType }>(
        `${prefix}/preview?${params.toString()}`,
      ),
    );
  },
  list: async (page: number, limit: number) => {
    const response = await http.get<{
      message: string;
      data: CampaignType[];
      total: number;
      page: number;
      limit: number;
    }>(`${prefix}?page=${page}&limit=${limit}`);
    if (response.payload === null) throw new Error('Error.EmptyPayload');
    return response.payload;
  },
  recipients: async (id: number, page: number, limit: number) => {
    const response = await http.get<{
      message: string;
      data: CampaignRecipientContactType[];
      total: number;
      page: number;
      limit: number;
    }>(`${prefix}/${id}/recipients?page=${page}&limit=${limit}`);
    if (response.payload === null) throw new Error('Error.EmptyPayload');
    return response.payload;
  },
  send: async (body: SendCampaignBodyType) =>
    unwrapData(
      await http.post<{ message: string; data: CampaignType }>(prefix, body),
    ),
};
