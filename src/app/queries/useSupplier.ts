import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  CreateSupplierBodyType,
  SupplierListQueryType,
  UpdateSupplierBodyType,
  supplierApiRequest,
} from '@/apiRequest/supplier';

const KEY = ['suppliers'];

/**
 * Danh mục nhà cung cấp.
 *
 * Không bật `refetchInterval`: danh mục đổi không thường xuyên, và refetch nền sẽ xoá chữ người
 * dùng đang gõ trong form. Đổi xong thì mutation tự invalidate — đủ tươi cho một danh mục.
 */
export const useGetSuppliers = (query: SupplierListQueryType = {}) =>
  useQuery({
    queryKey: [...KEY, query],
    queryFn: () => supplierApiRequest.list(query),
    staleTime: 60_000,
  });

export const useCreateSupplier = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateSupplierBodyType) =>
      supplierApiRequest.create(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
};

export const useUpdateSupplier = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: UpdateSupplierBodyType }) =>
      supplierApiRequest.update(id, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
};

export const useDeleteSupplier = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => supplierApiRequest.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
};
