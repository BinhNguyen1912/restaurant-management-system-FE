import http from '@/lib/http';

export type StockVarianceReasonType =
  | 'LOST'
  | 'DAMAGED'
  | 'BROKEN'
  | 'WRONG_ENTRY';
export type StocktakeStatusType = 'OPEN' | 'CLOSED' | 'CANCELLED';

export type StocktakeLineType = {
  id: number;
  sessionId: number;
  ingredientId: number;
  /** tồn sổ lúc MỞ phiên — chỉ để đối chiếu */
  bookQtyAtOpen: number;
  countedQty: number | null;
  /** tồn sổ đọc ngay trước khi ghi đè; có sau khi chốt */
  bookQtyAtClose: number | null;
  /** countedQty - bookQtyAtClose */
  variance: number | null;
  reason: StockVarianceReasonType | null;
  /** Decimal của Prisma -> JSON là chuỗi */
  unitCost: string | number | null;
  adjustmentValue: string | number | null;
  note: string | null;
  ingredient: { id: number; name: string; unitId: string };
};

export type StocktakeSessionType = {
  id: number;
  code: string;
  branchId: number;
  status: StocktakeStatusType;
  openedAt: string;
  closedAt: string | null;
  note: string | null;
  ledgerEntryId: number | null;
  createdById: number | null;
  closedById: number | null;
  lines: StocktakeLineType[];
};

export type StocktakeListItemType = Omit<StocktakeSessionType, 'lines'> & {
  lineCount: number;
  countedLines: number;
  variances: number;
};

export type StocktakeListType = {
  data: StocktakeListItemType[];
  total: number;
  page: number;
  limit: number;
};

export type StockWasteType = {
  id: number;
  branchId: number;
  ingredientId: number;
  quantity: number;
  reason: StockVarianceReasonType;
  note: string | null;
  occurredAt: string;
  unitCost: string | number;
  value: string | number;
  stockAfter: number;
  ledgerEntryId: number | null;
  createdById: number | null;
  createdAt: string;
  ingredient?: { id: number; name: string; unitId: string };
};

export type WasteReportRowType = {
  ingredientId: number;
  name: string;
  unitId: string;
  receivedQty: number;
  wasteQty: number;
  wasteValue: number;
  wasteRate: number;
};

export type WasteReportType = {
  fromDate: string;
  toDate: string;
  /** câu mô tả mẫu số của tỉ lệ — hiện nguyên văn dưới bảng */
  denominator: string;
  data: WasteReportRowType[];
  totals: { receivedQty: number; wasteQty: number; wasteValue: number };
};

export type StocktakeQueryType = {
  status?: StocktakeStatusType;
  branchId?: number;
  page?: number;
  limit?: number;
};

export type WasteQueryType = {
  fromDate: string;
  toDate: string;
  branchId?: number;
  ingredientId?: number;
  page?: number;
  limit?: number;
};

const prefix = '/stocktakes';

const toQueryString = (query: Record<string, string | number | undefined>) => {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '')
      searchParams.set(key, String(value));
  }
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
};

/** `http` trả `{ status, payload }`; màn hình chỉ cần payload nên bóc ngay tại đây */
const unwrap = <T>(response: { payload: T | null }): T => {
  if (response.payload === null) throw new Error('Error.EmptyResponse');
  return response.payload;
};

export const stocktakeApiRequest = {
  list: async (query: StocktakeQueryType = {}) =>
    unwrap(
      await http.get<StocktakeListType>(`${prefix}${toQueryString(query)}`),
    ),
  detail: async (id: number) =>
    unwrap(await http.get<StocktakeSessionType>(`${prefix}/${id}`)),
  /** Mở phiên: BE chụp tồn sổ hiện tại của mọi nguyên liệu (hoặc danh sách chỉ định) */
  open: async (body: {
    branchId?: number;
    note?: string;
    ingredientIds?: number[];
  }) => unwrap(await http.post<StocktakeSessionType>(prefix, body)),
  recordCounts: async (
    id: number,
    lines: {
      ingredientId: number;
      countedQty: number;
      reason?: StockVarianceReasonType;
      note?: string;
    }[],
  ) =>
    unwrap(
      await http.patch<StocktakeSessionType>(`${prefix}/${id}/counts`, {
        lines,
      }),
    ),
  /** Chốt: tồn = số đếm + một bút toán điều chỉnh; 422 khi có dòng lệch chưa khai lý do */
  close: async (id: number, body: { note?: string } = {}) =>
    unwrap(
      await http.post<StocktakeSessionType>(`${prefix}/${id}/close`, body),
    ),
  cancel: async (id: number) =>
    unwrap(await http.post<StocktakeSessionType>(`${prefix}/${id}/cancel`, {})),
  createWaste: async (body: {
    branchId?: number;
    ingredientId: number;
    quantity: number;
    reason: StockVarianceReasonType;
    note?: string;
    occurredAt?: string;
  }) => unwrap(await http.post<StockWasteType>(`${prefix}/wastes`, body)),
  listWastes: async (query: WasteQueryType) =>
    unwrap(
      await http.get<{
        data: StockWasteType[];
        total: number;
        page: number;
        limit: number;
      }>(`${prefix}/wastes${toQueryString(query)}`),
    ),
  wasteReport: async (query: WasteQueryType) =>
    unwrap(
      await http.get<WasteReportType>(
        `${prefix}/reports/waste${toQueryString(query)}`,
      ),
    ),
  /**
   * Nguyên liệu cho ô chọn của form hao hụt. `GET /ingredients` mặc định `limit=10` nên phải xin
   * rõ số lượng, nếu không danh sách chỉ hiện 10 dòng đầu và người dùng không chọn được nguyên liệu
   * thật sự bị hao hụt.
   */
  ingredientOptions: async () =>
    unwrap(
      await http.get<{
        data: { id: number; name: string; unitId: string; stock: number }[];
      }>('/ingredients?limit=500'),
    ),
};
