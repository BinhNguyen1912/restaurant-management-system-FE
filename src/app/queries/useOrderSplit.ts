import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  orderSplitApiRequest,
} from '@/apiRequest/orderSplit';
import { CreateOrderSplitBody } from '@/app/ValidationSchemas/order-split.schema';

const QUERY_KEY = ['order-split'];

/** Mọi thứ đụng tiền phải làm mới: đơn, sổ, ca, báo cáo — cùng bộ khoá với đường thu tiền cả loạt */
const invalidateMoney = (queryClient: ReturnType<typeof useQueryClient>) => {
  for (const queryKey of [
    ['orders'],
    ['order-detail'],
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
    mutationFn: (body: CreateOrderSplitBody) => orderSplitApiRequest.create(body),
    onSuccess: () => invalidateMoney(queryClient),
  });
};

export const usePaySplitPartMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, partIndex }: { id: number; partIndex: number }) =>
      orderSplitApiRequest.payPart(id, partIndex),
    onSuccess: () => invalidateMoney(queryClient),
  });
};
