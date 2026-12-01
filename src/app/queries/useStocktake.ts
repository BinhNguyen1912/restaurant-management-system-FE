import {
  StocktakeQueryType,
  WasteQueryType,
  stocktakeApiRequest,
} from '@/apiRequest/stocktake';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const QUERY_KEY = ['stocktakes'];

/**
 * Danh sách phiên kiểm kê. Không đặt `refetchInterval`: bảng đếm có ô nhập tay, tự làm mới giữa
 * lúc đang gõ sẽ nuốt số vừa nhập. Nút "Làm mới" ở màn hình là đường làm mới có chủ đích.
 */
export const useGetStocktakes = (query: StocktakeQueryType = {}) =>
  useQuery({
    queryKey: [...QUERY_KEY, 'list', query],
    queryFn: () => stocktakeApiRequest.list(query),
  });

export const useGetStocktake = (id: number, enabled = true) =>
  useQuery({
    queryKey: [...QUERY_KEY, 'detail', id],
    queryFn: () => stocktakeApiRequest.detail(id),
    enabled: enabled && id > 0,
  });

const useInvalidate = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    // tồn kho + giá vốn đổi -> bảng nguyên liệu và cảnh báo tồn thấp phải làm mới
    queryClient.invalidateQueries({ queryKey: ['ingredients'] });
  };
};

export const useOpenStocktake = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: stocktakeApiRequest.open,
    onSuccess: invalidate,
  });
};

export const useRecordCounts = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({
      id,
      lines,
    }: {
      id: number;
      lines: Parameters<typeof stocktakeApiRequest.recordCounts>[1];
    }) => stocktakeApiRequest.recordCounts(id, lines),
    onSuccess: invalidate,
  });
};

export const useCloseStocktake = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, note }: { id: number; note?: string }) =>
      stocktakeApiRequest.close(id, { note }),
    onSuccess: invalidate,
  });
};

export const useCancelStocktake = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => stocktakeApiRequest.cancel(id),
    onSuccess: invalidate,
  });
};

export const useGetStockWastes = (query: WasteQueryType) =>
  useQuery({
    queryKey: [...QUERY_KEY, 'wastes', query],
    queryFn: () => stocktakeApiRequest.listWastes(query),
  });

export const useCreateStockWaste = () => {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: stocktakeApiRequest.createWaste,
    onSuccess: invalidate,
  });
};

export const useGetWasteReport = (query: WasteQueryType) =>
  useQuery({
    queryKey: [...QUERY_KEY, 'report', query],
    queryFn: () => stocktakeApiRequest.wasteReport(query),
  });

/** Danh sách nguyên liệu đầy đủ cho ô chọn của form hao hụt (mặc định BE chỉ trả 10 dòng) */
export const useGetStocktakeIngredients = () =>
  useQuery({
    queryKey: [...QUERY_KEY, 'ingredient-options'],
    queryFn: stocktakeApiRequest.ingredientOptions,
    staleTime: 5 * 60_000,
  });
