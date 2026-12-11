import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  CreatePurchaseOrderBodyType,
  PurchaseOrderListQueryType,
  ReceivePurchaseOrderBodyType,
  UpdatePurchaseOrderBodyType,
  purchaseOrderApiRequest,
} from '@/apiRequest/purchaseOrder';

const KEY = ['purchase-orders'];

/**
 * Đơn mua hàng.
 *
 * `staleTime` ngắn (15s) chứ không phải 60s như danh mục: đơn mua đổi liên tục trong ngày nhận hàng,
 * và hai người (thủ kho + chủ quán) cùng nhìn một bảng. Mutation tự invalidate nên người vừa bấm thấy
 * số mới ngay; 15s chỉ để người thứ hai không nhìn bảng cũ quá lâu.
 */
export const useGetPurchaseOrders = (query: PurchaseOrderListQueryType = {}) =>
  useQuery({
    queryKey: [...KEY, query],
    queryFn: () => purchaseOrderApiRequest.list(query),
    staleTime: 15_000,
  });

export const useGetPurchaseOrder = (id: number | null) =>
  useQuery({
    queryKey: [...KEY, 'detail', id],
    queryFn: () => purchaseOrderApiRequest.detail(id as number),
    enabled: id !== null,
    staleTime: 15_000,
  });

export const usePurchaseOrderIngredientOptions = () =>
  useQuery({
    queryKey: ['ingredients', 'purchase-order-options'],
    queryFn: purchaseOrderApiRequest.ingredientOptions,
    staleTime: 5 * 60_000,
  });

const useInvalidate = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: KEY });
    /** nhận hàng làm tồn kho đổi — bảng nguyên liệu phải đọc lại */
    queryClient.invalidateQueries({ queryKey: ['ingredients'] });
  };
};

export const useCreatePurchaseOrder = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: CreatePurchaseOrderBodyType) =>
      purchaseOrderApiRequest.create(body),
    onSuccess: invalidate,
  });
};

export const useUpdatePurchaseOrder = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: number;
      body: UpdatePurchaseOrderBodyType;
    }) => purchaseOrderApiRequest.update(id, body),
    onSuccess: invalidate,
  });
};

export const useConfirmPurchaseOrder = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => purchaseOrderApiRequest.confirm(id),
    onSuccess: invalidate,
  });
};

export const useReceivePurchaseOrder = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: number;
      body: ReceivePurchaseOrderBodyType;
    }) => purchaseOrderApiRequest.receive(id, body),
    onSuccess: invalidate,
  });
};

export const useCancelPurchaseOrder = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) =>
      purchaseOrderApiRequest.cancel(id, reason),
    onSuccess: invalidate,
  });
};

export const useClosePurchaseOrder = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      purchaseOrderApiRequest.close(id, reason),
    onSuccess: invalidate,
  });
};
