import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { orderSplitApiRequest } from '@/apiRequest/orderSplit';
import { CreateOrderSplitBody } from '@/app/ValidationSchemas/order-split.schema';

const QUERY_KEY = ['order-split'];

/**
 * Làm mới các con số TIỀN (sổ, ca, báo cáo) + kế hoạch tách.
 *
 * KHÔNG đụng `['orders']` ở đây: bảng đơn dựng lại là Popover đang mở (khối tách nằm trong đó) bị
 * unmount, thu ngân mất danh sách phần ngay giữa lúc thu. Bảng đơn chỉ cần làm mới khi trạng thái
 * đơn thật sự đổi — tức lúc thu xong phần cuối (xem `usePaySplitPartMutation`).
 */
const refreshMoneyReports = (
  queryClient: ReturnType<typeof useQueryClient>,
) => {
  for (const queryKey of [
    QUERY_KEY,
    ['cash-shifts'],
    ['cash-book'],
    ['cash-book-lines'],
    ['ledger-entries'],
    ['ledger-integrity'],
    ['revenue-report'],
  ]) {
    queryClient.invalidateQueries({ queryKey });
  }
};

export const useOpenOrderSplit = (guestId?: number) =>
  useQuery({
    queryKey: [...QUERY_KEY, 'guest', guestId],
    queryFn: () => orderSplitApiRequest.getOpenByGuest(guestId as number),
    enabled: Boolean(guestId),
    // nhiều thu ngân cùng nhìn một bàn: số phần đổi thì phải thấy
    staleTime: 5_000,
    refetchInterval: 20_000,
  });

export const useCreateOrderSplitMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateOrderSplitBody) =>
      orderSplitApiRequest.create(body),
    onSuccess: () => refreshMoneyReports(queryClient),
  });
};

export const usePaySplitPartMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      partIndex,
      note,
    }: {
      id: number;
      partIndex: number;
      note?: string;
    }) => orderSplitApiRequest.payPart(id, partIndex, note),
    onSuccess: (response) => {
      refreshMoneyReports(queryClient);
      // Thu phần cuối thì các đơn chuyển PAID ⇒ lúc này mới làm mới bảng đơn
      if (response.payload?.status === 'COMPLETED') {
        queryClient.invalidateQueries({ queryKey: ['orders'] });
        queryClient.invalidateQueries({ queryKey: ['order-detail'] });
      }
    },
  });
};
