import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  CampaignSegmentType,
  campaignApiRequest,
  SendCampaignBodyType,
} from '@/apiRequest/campaign';

export const CAMPAIGN_QUERY_KEY = ['campaigns'];
export const CAMPAIGN_PREVIEW_QUERY_KEY = ['campaign-preview'];

/** Danh mục phân khúc + ngưỡng mặc định — dữ liệu tĩnh, lấy một lần. */
export const useGetCampaignSegments = () =>
  useQuery({
    queryKey: ['campaign-segments'],
    queryFn: campaignApiRequest.segments,
    staleTime: Infinity,
  });

/**
 * Xem trước danh sách người nhận.
 *
 * Chỉ chạy khi người dùng ĐÃ bấm "Xem trước" (`selection === null` thì không gọi): con số này là thứ
 * người dùng đối chiếu với log sau khi gửi, nên nó phải là kết quả của một lần bấm có chủ ý, không
 * phải một con số tự nhảy theo từng phím gõ. `nonce` cho phép bấm lại cùng tham số vẫn tính lại.
 */
export const usePreviewCampaign = (
  selection: {
    segment: CampaignSegmentType;
    days?: number;
    amount?: number;
    nonce: number;
  } | null,
) =>
  useQuery({
    queryKey: [...CAMPAIGN_PREVIEW_QUERY_KEY, selection],
    queryFn: () =>
      campaignApiRequest.preview({
        segment: selection!.segment,
        days: selection!.days,
        amount: selection!.amount,
      }),
    enabled: selection !== null,
    staleTime: 0,
    gcTime: 0,
    placeholderData: undefined,
  });

export const useGetCampaignList = (page: number, limit: number) =>
  useQuery({
    queryKey: [...CAMPAIGN_QUERY_KEY, page, limit],
    queryFn: () => campaignApiRequest.list(page, limit),
    placeholderData: keepPreviousData,
  });

/** Danh sách người nhận (có tên/SĐT) — lần đọc PII, chỉ gọi khi người dùng mở hộp thoại. */
export const useGetCampaignRecipients = (
  campaignId: number | null,
  page: number,
  limit: number,
) =>
  useQuery({
    queryKey: [...CAMPAIGN_QUERY_KEY, 'recipients', campaignId, page, limit],
    queryFn: () => campaignApiRequest.recipients(campaignId!, page, limit),
    enabled: campaignId !== null,
    placeholderData: keepPreviousData,
  });

export const useSendCampaign = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SendCampaignBodyType) => campaignApiRequest.send(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CAMPAIGN_QUERY_KEY });
    },
    onError: () => {
      // 409 = danh sách đã đổi kể từ lúc xem trước. Lần tính lại là bắt buộc: con số cũ vừa thành
      // lời nói dối, và người dùng cần thấy con số mới trước khi quyết định bấm gửi lần nữa.
      queryClient.invalidateQueries({ queryKey: CAMPAIGN_PREVIEW_QUERY_KEY });
    },
  });
};
